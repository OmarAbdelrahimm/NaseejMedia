import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { colors, fontFamily, hexToRgba } from '../lib/brand';
import { RTLText } from '../components/RTLText';
import { FontGate } from '../styles/FontGate';

/**
 * EP-001 thumbnail candidates (1280×720). Three distinct visual ideas, one accent rule:
 * gold is the only emphasis colour, no pure white, no human faces, emblem ≤ 8% of the frame.
 * Legibility budget: headline must survive a 320×180 downscale (min cap height ≈ 90 px @720p).
 */
export type ThumbProps = {
  variant: 'paper' | 'door' | 'crowd';
  headline: string;
  kicker: string;
};

const Emblem: React.FC<{ size: number; opacity?: number }> = ({ size, opacity = 0.95 }) => (
  <Img
    src={staticFile('assets/brand/derived/emblem_alpha.png')}
    style={{ width: size, height: size, objectFit: 'contain', opacity }}
  />
);

/** Shared chrome (kicker + wordmark). `ink` switches it for paper-on-paper backgrounds. */
const Frame: React.FC<{
  children: React.ReactNode;
  kicker: string;
  ink?: boolean;
  bg?: string;
}> = ({ children, kicker, ink = false, bg = colors.charcoal }) => {
  const chrome = ink ? hexToRgba(colors.inkOnIvory, 0.72) : hexToRgba(colors.ivory, 0.72);
  return (
    <AbsoluteFill style={{ background: bg, fontFamily: fontFamily('kufi') }}>
      <AbsoluteFill
        style={{
          background: ink
            ? `radial-gradient(130% 110% at 78% 8%, ${hexToRgba(colors.ivory, 0.9)} 0%, ${colors.ivory} 58%)`
            : `radial-gradient(120% 100% at 22% 12%, ${hexToRgba(colors.charcoalSoft, 0.95)} 0%, ${colors.charcoal} 62%)`,
        }}
      />
      {children}
      {/* kicker */}
      <div style={{ position: 'absolute', top: 34, right: 44, display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 30, height: 2, background: colors.gold }} />
        <RTLText
          fontFamily={fontFamily('kufi')}
          fontSize={22}
          fontWeight={500}
          color={chrome}
          textAlign="right"
          lineHeight={1.5}
        >
          {kicker}
        </RTLText>
      </div>
      {/* wordmark */}
      <div style={{ position: 'absolute', bottom: 30, left: 40, display: 'flex', alignItems: 'center', gap: 14 }}>
        <Emblem size={86} />
        <RTLText
          fontFamily={fontFamily('kufi')}
          fontSize={24}
          fontWeight={700}
          color={ink ? hexToRgba(colors.inkOnIvory, 0.8) : hexToRgba(colors.ivory, 0.86)}
          textAlign="right"
          lineHeight={1.5}
        >
          نسيج
        </RTLText>
      </div>
    </AbsoluteFill>
  );
};

/** H1 — «كسر اليقين»: a page of proof with the irrational number, and a gold crack through it. */
const PaperVariant: React.FC<{ headline: string; kicker: string }> = ({ headline, kicker }) => (
  <Frame kicker={kicker}>
    <div
      style={{
        position: 'absolute',
        inset: '86px 56px 96px 56px',
        background: `linear-gradient(168deg, #FBF3E4 0%, ${colors.ivory} 46%, #EADCC4 100%)`,
        transform: 'rotate(-1.1deg)',
        boxShadow: '0 30px 70px rgba(0,0,0,0.6)',
        overflow: 'hidden',
      }}
    >
      {/* the number (LTR-isolated so √ stays on the left of ٢) */}
      <div
        dir="ltr"
        style={{
          position: 'absolute',
          left: 44,
          top: 30,
          fontFamily: 'Amiri, serif',
          fontSize: 252,
          fontWeight: 700,
          color: hexToRgba(colors.inkOnIvory, 0.9),
          lineHeight: 1.1,
          whiteSpace: 'nowrap',
        }}
      >
        √٢
      </div>
      {/* the crack */}
      <div
        style={{
          position: 'absolute',
          top: -4,
          height: 430,
          right: '37%',
          width: 3,
          background: `linear-gradient(180deg, ${hexToRgba(colors.gold, 0.35)} 0%, ${colors.gold} 34%, ${hexToRgba(colors.gold, 0.75)} 88%, ${hexToRgba(colors.gold, 0.25)} 100%)`,
          transform: 'rotate(8deg)',
        }}
      />
      {/* headline, ink on paper */}
      <div
        style={{
          position: 'absolute',
          right: 46,
          bottom: 34,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
        }}
      >
        <div style={{ width: 96, height: 5, background: colors.gold, marginBottom: 20 }} />
        <RTLText
          fontFamily={fontFamily('kufi')}
          fontSize={102}
          fontWeight={700}
          color={colors.inkOnIvory}
          textAlign="right"
          lineHeight={1.12}
          style={{ whiteSpace: 'nowrap' }}
        >
          {headline}
        </RTLText>
      </div>
    </div>
  </Frame>
);

/** H2 — «قفل الباب؟»: a shut door on ink, light escaping the seam. */
const DoorVariant: React.FC<{ headline: string; kicker: string }> = ({ headline, kicker }) => {
  const doorTop = -10;
  const doorBottom = 596;
  return (
    <Frame kicker={kicker} ink bg={colors.ivory}>
      {/* door leaf */}
      <div
        style={{
          position: 'absolute',
          left: 96,
          top: doorTop,
          width: 330,
          height: doorBottom - doorTop,
          background: `linear-gradient(96deg, ${hexToRgba(colors.charcoalSoft, 1)} 0%, ${colors.charcoal} 58%, #0B1113 100%)`,
          boxShadow: '0 22px 50px rgba(20,32,31,0.35)',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 22,
            border: `1px solid ${hexToRgba(colors.gold, 0.16)}`,
          }}
        />
        {/* handle */}
        <div
          style={{
            position: 'absolute',
            right: 30,
            top: '42%',
            width: 11,
            height: 74,
            borderRadius: 6,
            background: `linear-gradient(180deg, ${colors.goldSoft}, ${colors.gold})`,
            boxShadow: `0 0 24px ${hexToRgba(colors.gold, 0.65)}`,
          }}
        />
      </div>
      {/* light escaping the right seam */}
      <div
        style={{
          position: 'absolute',
          left: 422,
          top: doorTop,
          width: 7,
          height: doorBottom - doorTop + 12,
          background: `linear-gradient(180deg, ${hexToRgba(colors.goldSoft, 0.55)}, ${colors.goldSoft} 40%, ${colors.gold} 92%)`,
          boxShadow: `0 0 70px 16px ${hexToRgba(colors.gold, 0.5)}`,
        }}
      />
      {/* ground shadow */}
      <div
        style={{
          position: 'absolute',
          left: 70,
          top: doorBottom - 6,
          width: 400,
          height: 26,
          background: `radial-gradient(50% 50% at 50% 50%, ${hexToRgba(colors.inkOnIvory, 0.4)} 0%, transparent 70%)`,
          filter: 'blur(6px)',
        }}
      />
      {/* headline, ink on the wall */}
      <div
        style={{
          position: 'absolute',
          right: 84,
          top: 250,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
        }}
      >
        <div style={{ width: 96, height: 5, background: colors.gold, marginBottom: 22 }} />
        <RTLText
          fontFamily={fontFamily('kufi')}
          fontSize={132}
          fontWeight={700}
          color={colors.inkOnIvory}
          textAlign="right"
          lineHeight={1.12}
          style={{ whiteSpace: 'nowrap' }}
        >
          {headline}
        </RTLText>
      </div>
    </Frame>
  );
};

/** H3 — «مفيش غير كده»: an anonymous field, one gold dot. */
const CrowdVariant: React.FC<{ headline: string; kicker: string }> = ({ headline, kicker }) => {
  const dots = Array.from({ length: 84 });
  return (
    <Frame kicker={kicker}>
      <div
        style={{
          position: 'absolute',
          inset: '70px 90px 262px 90px',
          display: 'grid',
          gridTemplateColumns: 'repeat(14, 1fr)',
          gap: 16,
          alignItems: 'center',
        }}
      >
        {dots.map((_, i) => {
          const gold = i === 47;
          return (
            <div
              key={i}
              style={{
                width: gold ? 44 : 22,
                height: gold ? 44 : 22,
                borderRadius: '50%',
                margin: '0 auto',
                background: gold ? colors.goldSoft : hexToRgba(colors.ivory, 0.3),
                boxShadow: gold ? `0 0 26px ${hexToRgba(colors.gold, 0.8)}` : undefined,
              }}
            />
          );
        })}
      </div>
      <div
        style={{
          position: 'absolute',
          bottom: 108,
          right: 96,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
        }}
      >
        <RTLText
          fontFamily={fontFamily('kufi')}
          fontSize={104}
          fontWeight={700}
          color={colors.ivory}
          textAlign="right"
          lineHeight={1.12}
          style={{ whiteSpace: 'nowrap', textShadow: '0 4px 14px rgba(0,0,0,0.45)' }}
        >
          {headline}
        </RTLText>
        <div style={{ height: 6, background: colors.gold, marginTop: 24, width: 210 }} />
      </div>
    </Frame>
  );
};

export const Thumbnail: React.FC<ThumbProps> = ({ variant, headline, kicker }) => (
  <FontGate>
    {variant === 'paper' ? (
      <PaperVariant headline={headline} kicker={kicker} />
    ) : variant === 'door' ? (
      <DoorVariant headline={headline} kicker={kicker} />
    ) : (
      <CrowdVariant headline={headline} kicker={kicker} />
    )}
  </FontGate>
);
