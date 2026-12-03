import React from 'react';
import { Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, interpolate } from 'remotion';
import type { Asset, Clip, Timeline } from '../lib/timeline-schema';
import { FontGate } from '../styles/FontGate';
import { DialogueClip } from '../components/DialogueClip';
import { BRoll } from '../components/BRoll';
import { ContextCard } from '../components/ContextCard';
import { KineticType } from '../components/KineticType';
import { Outro } from '../components/Outro';
import { CaptionLayer } from '../components/CaptionLayer';
import { SourceLowerThird } from '../components/SourceLowerThird';
import { IdentityMark } from '../components/IdentityMark';

const VISUAL_KINDS = new Set(['a-roll', 'b-roll', 'card', 'typography', 'outro']);
const VIDEO_KINDS = new Set(['a-roll', 'b-roll']);

/** Renders one visual clip with per-frame fade opacity for motivated dissolves. */
const VisualItem: React.FC<{
  clip: Clip;
  asset: Asset;
  fadeIn: number;
  fadeOut: number;
  vertical: boolean;
}> = ({ clip, asset, fadeIn, fadeOut, vertical }) => {
  const frame = useCurrentFrame();
  let opacity = 1;
  if (fadeIn > 0) {
    opacity = Math.min(opacity, interpolate(frame, [0, fadeIn], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  }
  if (fadeOut > 0) {
    opacity = Math.min(opacity, interpolate(frame, [clip.durationInFrames - fadeOut, clip.durationInFrames], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  }

  let content: React.ReactNode;
  if (clip.kind === 'card') {
    content = <ContextCard textAr={clip.textAr ?? ''} durationInFrames={clip.durationInFrames} vertical={vertical} />;
  } else if (clip.kind === 'typography') {
    content = <KineticType textAr={clip.textAr ?? ''} durationInFrames={clip.durationInFrames} vertical={vertical} />;
  } else if (clip.kind === 'outro') {
    content = <Outro durationInFrames={clip.durationInFrames} vertical={vertical} />;
  } else if (clip.kind === 'b-roll') {
    content = <BRoll asset={asset} clip={clip} opacity={opacity} />;
  } else {
    content = <DialogueClip asset={asset} clip={clip} opacity={opacity} />;
  }

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: clip.kind === 'card' || clip.kind === 'typography' || clip.kind === 'outro' ? 1 : opacity }}>
      {content}
      {clip.lowerThird ? <SourceLowerThird lowerThird={clip.lowerThird} vertical={vertical} /> : null}
    </div>
  );
};

/**
 * Timeline-driven cinematic master. Plays the approved radio-edit master audio as a
 * single track; all source visuals are muted and aligned to integer frames.
 * Audio-first (master directive §8/§9). Works for 16:9 and purpose-built 9:16.
 */
export const EpisodeVisual: React.FC<Timeline & { vertical?: boolean }> = (timeline) => {
  const { vertical = false } = timeline;
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const assetById = new Map(timeline.assets.map((a) => [a.id, a]));
  const masterAsset = timeline.episode.masterAudioAssetId
    ? assetById.get(timeline.episode.masterAudioAssetId)
    : undefined;

  const visualClips = timeline.clips
    .filter((c) => VISUAL_KINDS.has(c.kind))
    .sort((a, b) => a.timelineInFrames - b.timelineInFrames);

  const allCaptions = timeline.clips.flatMap((c) => c.captions ?? []);

  // Motivated dissolves: extend the outgoing video clip's tail over the incoming
  // clip's first D frames (requires source handles). Falls back to a hard cut.
  const tails: Array<{ key: string; from: number; dur: number; clip: Clip; asset: Asset }> = [];
  for (let i = 1; i < visualClips.length; i++) {
    const cur = visualClips[i];
    const prev = visualClips[i - 1];
    const t = cur.transitionIn;
    if (t?.type === 'dissolve' && t.durationFrames > 0 && VIDEO_KINDS.has(prev.kind) && VIDEO_KINDS.has(cur.kind)) {
      const prevAsset = assetById.get(prev.assetId);
      const tailStart = prev.sourceInFrames + prev.durationInFrames;
      const canExtend = prevAsset && prevAsset.kind === 'video' &&
        (prevAsset.sourceOutFrames === undefined || tailStart + t.durationFrames <= prevAsset.sourceOutFrames);
      if (canExtend && prevAsset) {
        tails.push({
          key: `tail-${cur.id}`,
          from: cur.timelineInFrames,
          dur: t.durationFrames,
          clip: { ...prev, id: `${prev.id}-tail`, sourceInFrames: tailStart, durationInFrames: t.durationFrames, transitionIn: undefined, lowerThird: undefined, motion: { type: 'static' } },
          asset: prevAsset,
        });
      }
    }
  }

  return (
    <FontGate>
      <div style={{ position: 'absolute', inset: 0, width, height, background: '#101719', overflow: 'hidden' }}>
        {masterAsset ? <Audio src={staticFile(masterAsset.src)} /> : null}

        {visualClips.map((clip, idx) => {
          const asset = assetById.get(clip.assetId);
          if (!asset) return null;
          const next = visualClips[idx + 1];
          const fadeIn = clip.transitionIn?.type === 'dissolve' && VIDEO_KINDS.has(clip.kind) ? clip.transitionIn.durationFrames : 0;
          const fadeOut = next?.transitionIn?.type === 'dissolve' && VIDEO_KINDS.has(clip.kind) && VIDEO_KINDS.has(next.kind) ? next.transitionIn.durationFrames : 0;
          return (
            <Sequence key={clip.id} from={clip.timelineInFrames} durationInFrames={clip.durationInFrames} layout="none">
              <VisualItem clip={clip} asset={asset} fadeIn={fadeIn} fadeOut={fadeOut} vertical={vertical} />
            </Sequence>
          );
        })}

        {tails.map((t) => (
          <Sequence key={t.key} from={t.from} durationInFrames={t.dur} layout="none">
            <TailFade clip={t.clip} asset={t.asset} />
          </Sequence>
        ))}

        <CaptionLayer captions={allCaptions} absoluteFrame={frame} vertical={vertical} />
        {visualClips.some((c) => c.kind !== 'outro' && c.timelineInFrames <= frame && frame < c.timelineInFrames + c.durationInFrames) ? (
          <IdentityMark vertical={vertical} />
        ) : null}
      </div>
    </FontGate>
  );
};

const TailFade: React.FC<{ clip: Clip; asset: Asset }> = ({ clip, asset }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, clip.durationInFrames], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', inset: 0, opacity }}>
      <DialogueClip asset={asset} clip={clip} />
    </div>
  );
};
