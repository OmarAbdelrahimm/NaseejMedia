import React from 'react';
import { AbsoluteFill, Img, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { colors, fontFamily, hexToRgba } from '../lib/brand';
import { RTLText } from '../components/RTLText';
import { FontGate } from '../styles/FontGate';

/**
 * NASEEJ Editorial Language v1 — style proof (silent picture; audio is mixed in ffmpeg).
 *
 * Craft rules encoded here (see editorial/style_bible_v1.md):
 *  - Arabic animates by WORD, never by letter (letter-spacing would break joins).
 *  - Graphics step "on twos" (12 fps feel inside 30 fps) — footage stays smooth.
 *  - The quotation is an artefact: cream document, crop marks, source line, gold
 *    highlighter sweep timed to the word being read.
 *  - Every hold carries secondary motion (slow drift) so nothing looks frozen.
 *  - No pure white; no more than two accents on screen at once.
 */

const ON_TWOS = 2;

/** Quantise a local frame counter so graphics step instead of gliding. */
const q = (frame: number) => Math.floor(frame / ON_TWOS) * ON_TWOS;

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Scene map — single source of truth, mirrored by the ffmpeg audio mix. */
export const PROOF_TIMELINE = {
  fps: 30,
  total: 852,
  scenes: {
    title: { from: 0, to: 78 },
    document: { from: 78, to: 270 },
    narr1: { from: 270, to: 480 },
    narr2: { from: 480, to: 762 },
    end: { from: 762, to: 852 },
  },
  vo: { l1Start: 282, l2Start: 488 },
} as const;

const GRAIN_HINT = hexToRgba(colors.ivory, 0.04);

/** Owner-supplied emblem, keyed to alpha by a derived copy
 *  (assets/brand/derived/emblem_alpha.png). The master file is never modified. */
const Emblem: React.FC<{ size: number; opacity?: number; scale?: number }> = ({
  size,
  opacity = 1,
  scale = 1,
}) => (
  <Img
    src={staticFile('assets/brand/derived/emblem_alpha.png')}
    style={{
      width: size,
      height: size,
      objectFit: 'contain',
      opacity,
      transform: `scale(${scale})`,
    }}
  />
);

/** Deterministic ink-wash backdrop shared by every scene. */
const Backdrop: React.FC<{ drift?: number }> = ({ drift = 0 }) => {
  return (
    <AbsoluteFill style={{ background: colors.charcoal }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(120% 90% at 78% 18%, ${hexToRgba(colors.charcoalSoft, 0.9)} 0%, ${colors.charcoal} 62%)`,
        }}
      />
      <AbsoluteFill
        style={{
          transform: `translateY(${drift}px)`,
          background: `linear-gradient(180deg, ${hexToRgba(colors.tealDeep, 0.16)} 0%, transparent 42%)`,
        }}
      />
      <AbsoluteFill style={{ display: 'flex', flexDirection: 'row', opacity: 0.5 }}>
        {Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              borderRight: `1px solid ${hexToRgba(colors.ivory, i % 4 === 3 ? 0.05 : 0.022)}`,
            }}
          />
        ))}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: GRAIN_HINT, mixBlendMode: 'overlay' }} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ 1. title */
const TitleScene: React.FC = () => {
  const frame = useCurrentFrame();
  const f = q(frame);
  const rule = interpolate(f, [8, 34], [0, 1], clamp);
  const reveal = interpolate(f, [14, 46], [0, 1], clamp);
  const lift = interpolate(f, [10, 40], [14, 0], clamp);
  const fade = interpolate(f, [0, 10], [0, 1], clamp);
  const drift = interpolate(frame, [0, 78], [3, -3], clamp);

  return (
    <AbsoluteFill style={{ opacity: fade }}>
      <Backdrop drift={drift} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 980, textAlign: 'center', transform: `translateY(${lift}px)` }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 6 }}>
            <Emblem size={150} opacity={0.95} scale={0.96 + 0.04 * rule} />
          </div>
          <RTLText
            fontFamily={fontFamily('kufi')}
            fontSize={26}
            fontWeight={500}
            color={hexToRgba(colors.goldSoft, 0.85)}
            textAlign="center"
            lineHeight={1.6}
          >
            نسيج · الحلقة الأولى
          </RTLText>
          <div
            style={{
              height: 2,
              width: `${rule * 100}%`,
              background: colors.gold,
              margin: '22px auto 30px',
              opacity: 0.9,
            }}
          />
          <div style={{ clipPath: `inset(0 0 0 ${(1 - reveal) * 100}%)` }}>
            <RTLText
              fontFamily={fontFamily('kufi')}
              fontSize={132}
              fontWeight={700}
              color={colors.ivory}
              textAlign="center"
              lineHeight={1.45}
              style={{ letterSpacing: 0 }}
            >
              ثمن اليقين
            </RTLText>
          </div>
          <RTLText
            fontFamily={fontFamily('editorial')}
            fontSize={34}
            fontWeight={400}
            color={hexToRgba(colors.ivory, 0.72)}
            textAlign="center"
            lineHeight={1.7}
            style={{ marginTop: 18 }}
          >
            هل الثقة المطلقة قوة… أم أول علامة على أن العقل أقفل الباب؟
          </RTLText>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* --------------------------------------------------------------- 2. document */
const DocumentScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const f = q(frame);
  const enter = interpolate(f, [0, 16], [0, 1], clamp);
  const sweep = interpolate(f, [34, 78], [0, 1], clamp); // highlight lands on the key phrase
  const drift = interpolate(frame, [0, 192], [0, -6], clamp);

  const panelW = Math.round(width * 0.72);
  const panelH = Math.round(height * 0.74);

  return (
    <AbsoluteFill>
      <Backdrop drift={drift} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div
          style={{
            width: panelW,
            height: panelH,
            background: colors.ivory,
            opacity: enter,
            transform: `translateY(${(1 - enter) * 26}px) rotate(-0.35deg)`,
            boxShadow: '0 40px 90px rgba(0,0,0,0.55)',
            padding: '54px 62px',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            position: 'relative',
          }}
        >
          {/* ruled baselines — the page reads as printed stock, not a slide */}
          <div style={{ position: 'absolute', inset: '54px 62px', pointerEvents: 'none' }}>
            {Array.from({ length: 11 }).map((_, i) => (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: `${6 + i * 8.4}%`,
                  height: 1,
                  background: hexToRgba(colors.inkOnIvory, i % 4 === 0 ? 0.07 : 0.035),
                }}
              />
            ))}
          </div>

          {/* archival crop marks */}
          {([
            { top: 22, left: 22 },
            { top: 22, right: 22 },
            { bottom: 22, left: 22 },
            { bottom: 22, right: 22 },
          ] as React.CSSProperties[]).map((pos, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                width: 22,
                height: 22,
                ...pos,
                borderTop: i < 2 ? `1.5px solid ${hexToRgba(colors.inkOnIvory, 0.35)}` : undefined,
                borderBottom: i >= 2 ? `1.5px solid ${hexToRgba(colors.inkOnIvory, 0.35)}` : undefined,
                borderRight: i % 2 === 0 ? `1.5px solid ${hexToRgba(colors.inkOnIvory, 0.35)}` : undefined,
                borderLeft: i % 2 === 1 ? `1.5px solid ${hexToRgba(colors.inkOnIvory, 0.35)}` : undefined,
              }}
            />
          ))}

          <div>
            <RTLText
              fontFamily={fontFamily('body')}
              fontSize={22}
              fontWeight={600}
              color={hexToRgba(colors.inkOnIvory, 0.55)}
              textAlign="right"
              lineHeight={1.6}
            >
              من أرشيف الكلمات — نُقل حرفيًا، بلا إعادة أداء
            </RTLText>
            <div style={{ height: 1, background: hexToRgba(colors.inkOnIvory, 0.12), margin: '16px 0 34px' }} />
          </div>

          <div>
            <RTLText
              fontFamily={fontFamily('editorial')}
              fontSize={74}
              fontWeight={700}
              color={colors.inkOnIvory}
              textAlign="right"
              lineHeight={1.55}
            >
              <span
                style={{
                  position: 'relative',
                  display: 'inline-block',
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    right: 0,
                    bottom: 2,
                    height: '42%',
                    width: `${sweep * 100}%`,
                    background: hexToRgba(colors.gold, 0.5),
                    zIndex: 0,
                  }}
                />
                <span style={{ position: 'relative', zIndex: 1 }}>جودة أفكارك</span>
              </span>{' '}
              تؤثر على جودة حياتك.
            </RTLText>

            <RTLText
              fontFamily={fontFamily('editorial')}
              fontSize={40}
              fontWeight={400}
              color={hexToRgba(colors.inkOnIvory, 0.72)}
              textAlign="right"
              lineHeight={1.7}
              style={{ marginTop: 26 }}
            >
              ثم يسأل: هل نحن واعون بجودة أفكارنا في اللحظات المهمة؟
            </RTLText>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div>
              <RTLText
                fontFamily={fontFamily('display')}
                fontSize={28}
                fontWeight={700}
                color={colors.inkOnIvory}
                textAlign="right"
                lineHeight={1.5}
              >
                ناصر العقيل
              </RTLText>
              <RTLText
                fontFamily={fontFamily('body')}
                fontSize={19}
                fontWeight={500}
                color={hexToRgba(colors.inkOnIvory, 0.55)}
                textAlign="right"
                lineHeight={1.6}
              >
                دوباميكافين — التفكير الواضح · ج١
              </RTLText>
            </div>
            <div
              style={{
                fontFamily: fontFamily('body'),
                fontSize: 17,
                color: hexToRgba(colors.inkOnIvory, 0.45),
                direction: 'ltr',
              }}
            >
              TIMECODE UNVERIFIED · PROOF
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------- 3. narration 1 */
const Narration: React.FC<{
  words: string[];
  highlight?: string;
  startFrame: number;
  endFrame: number;
  fontSize?: number;
  door?: boolean;
  question?: string;
  chapter?: string;
}> = ({ words, highlight, startFrame, endFrame, fontSize = 96, door = false, question, chapter }) => {
  const frame = useCurrentFrame();
  const f = q(frame);
  const window = endFrame - startFrame;
  const weights = words.map((w) => w.length + 2);
  const total = weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  const appear = words.map((_, i) => {
    const start = startFrame + (acc / total) * window;
    acc += weights[i];
    return start;
  });

  const doorProgress = door
    ? interpolate(f, [startFrame, endFrame], [0, 1], clamp)
    : 0;

  const exit = interpolate(frame, [endFrame - 6, endFrame], [1, 0], clamp);

  return (
    <AbsoluteFill style={{ opacity: exit }}>
      <Backdrop drift={interpolate(frame, [0, 210], [4, -4], clamp)} />
      {door ? (
        <>
          {([0, 1] as const).map((side) => (
            <div
              key={side}
              style={{
                position: 'absolute',
                top: '18%',
                bottom: '18%',
                ...(side === 0 ? { right: 0 } : { left: 0 }),
                width: `${22 * doorProgress}%`,
                background: side === 0 ? hexToRgba(colors.ivory, 0.035) : hexToRgba(colors.tealDeep, 0.14),
                borderLeft: side === 0 ? `2px solid ${hexToRgba(colors.gold, 0.55)}` : undefined,
                borderRight: side === 1 ? `2px solid ${hexToRgba(colors.gold, 0.55)}` : undefined,
                opacity: 0.9,
              }}
            />
          ))}
        </>
      ) : null}

      {chapter ? (
        <div
          style={{
            position: 'absolute',
            top: 96,
            right: 120,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            opacity: interpolate(f, [6, 16], [0, 1], clamp),
          }}
        >
          <div style={{ width: 26, height: 2, background: colors.gold }} />
          <RTLText
            fontFamily={fontFamily('kufi')}
            fontSize={20}
            fontWeight={500}
            color={hexToRgba(colors.ivory, 0.6)}
            textAlign="right"
            lineHeight={1.6}
          >
            {chapter}
          </RTLText>
        </div>
      ) : null}

      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: '64%', textAlign: 'center' }}>
          <div
            dir="rtl"
            lang="ar"
            style={{
              fontFamily: fontFamily('display'),
              fontWeight: 700,
              fontSize,
              lineHeight: 1.6,
              color: colors.ivory,
              unicodeBidi: 'isolate',
            }}
          >
            {words.map((w, i) => {
              const isOn = f >= appear[i];
              const hot = highlight ? w.includes(highlight) : false;
              return (
                <span
                  key={`${w}-${i}`}
                  style={{
                    display: 'inline-block',
                    margin: '0 10px',
                    opacity: isOn ? 1 : 0,
                    transform: isOn ? 'translateY(0)' : 'translateY(10px)',
                    color: hot ? colors.goldSoft : colors.ivory,
                  }}
                >
                  {w}
                </span>
              );
            })}
          </div>

          {question ? (
            <RTLText
              fontFamily={fontFamily('editorial')}
              fontSize={44}
              fontWeight={700}
              color={hexToRgba(colors.goldSoft, f > endFrame - 56 ? 0.95 : 0)}
              textAlign="center"
              lineHeight={1.7}
              style={{ marginTop: 30 }}
            >
              {question}
            </RTLText>
          ) : null}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ----------------------------------------------------------------- 4. end card */
const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const f = q(frame);
  const mark = interpolate(f, [0, 10], [0, 1], clamp);
  const name = interpolate(f, [6, 18], [0, 1], clamp);
  const slogan = interpolate(f, [16, 28], [0, 1], clamp);
  const handle = interpolate(f, [26, 38], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <Backdrop />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 18 }}>
            <Emblem size={320} opacity={mark} scale={0.94 + 0.06 * mark} />
          </div>
          <RTLText
            fontFamily={fontFamily('kufi')}
            fontSize={92}
            fontWeight={700}
            color={colors.ivory}
            textAlign="center"
            lineHeight={1.4}
          >
            نسيج
          </RTLText>
          <RTLText
            fontFamily={fontFamily('editorial')}
            fontSize={34}
            fontWeight={400}
            color={hexToRgba(colors.ivory, 0.82 * slogan)}
            textAlign="center"
            lineHeight={1.7}
            style={{ marginTop: 10 }}
          >
            أصوات متعددة.. ومعنى واحد.
          </RTLText>
          <div
            style={{
              marginTop: 28,
              fontFamily: fontFamily('body'),
              fontSize: 20,
              letterSpacing: 1.2,
              direction: 'ltr',
              color: hexToRgba(colors.goldSoft, 0.9 * handle),
            }}
          >
            @NaseejMedia
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Master proof composition: five scenes, silence only (audio mixed downstream). */
export const EditorialProof: React.FC = () => {
  const { scenes, vo } = PROOF_TIMELINE;
  return (
    <FontGate>
      <AbsoluteFill style={{ background: colors.charcoal }}>
        <Sequence from={scenes.title.from} durationInFrames={scenes.title.to - scenes.title.from} layout="none">
          <TitleScene />
        </Sequence>
        <Sequence from={scenes.document.from} durationInFrames={scenes.document.to - scenes.document.from} layout="none">
          <DocumentScene />
        </Sequence>
        <Sequence from={scenes.narr1.from} durationInFrames={scenes.narr1.to - scenes.narr1.from} layout="none">
          <Narration
            words={'في الواقع… عقلك وعقل الإنسان في العموم يحب الإغلاق'.split(' ')}
            highlight="الإغلاق"
            startFrame={vo.l1Start - scenes.narr1.from}
            endFrame={scenes.narr1.to - scenes.narr1.from - 10}
            chapter="٠١ · الإغلاق"
            door
          />
        </Sequence>
        <Sequence from={scenes.narr2.from} durationInFrames={scenes.narr2.to - scenes.narr2.from} layout="none">
          <Narration
            words={'إحنا لا ننبحث عن الحقيقة بقدر ما ننبحث عن نهايةٍ مريحة للجملة'.split(' ')}
            highlight="مريحة"
            question="صح ولا لأ؟"
            startFrame={vo.l2Start - scenes.narr2.from}
            endFrame={scenes.narr2.to - scenes.narr2.from - 70}
            fontSize={88}
            chapter="٠٢ · السؤال"
          />
        </Sequence>
        <Sequence from={scenes.end.from} durationInFrames={scenes.end.to - scenes.end.from} layout="none">
          <EndCard />
        </Sequence>
      </AbsoluteFill>
    </FontGate>
  );
};
