import React from 'react';
import { Img, OffthreadVideo, interpolate, staticFile, useCurrentFrame } from 'remotion';
import type { Asset, Clip } from '../lib/timeline-schema';
import { motion as motionTokens } from '../lib/brand';

/**
 * Shared muted source visual (A-roll / B-roll) with restrained, motivated motion.
 * Audio is NOT taken from source here — the visual master plays the approved
 * radio-edit master track (audio-first, master directive §8/§9).
 */
export const SourceVisual: React.FC<{
  asset: Asset;
  clip: Clip;
  opacity?: number;
}> = ({ asset, clip, opacity = 1 }) => {
  const frame = useCurrentFrame();
  const dur = clip.durationInFrames;
  const m = clip.motion;

  let transform = 'none';
  if (m && m.type !== 'static') {
    const [s0, s1] = motionTokens.kenBurnsScaleRange;
    const fromScale = m.fromScale ?? s0;
    const toScale = m.toScale ?? s1;
    const scale = interpolate(frame, [0, dur], [fromScale, toScale], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const tx = interpolate(frame, [0, dur], [m.fromX ?? 0, m.toX ?? 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const ty = interpolate(frame, [0, dur], [m.fromY ?? 0, m.toY ?? 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    transform = `scale(${scale}) translate(${tx * 2}%, ${ty * 2}%)`;
  }

  const style: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    transform,
    opacity,
  };

  const trimBefore = clip.sourceInFrames;
  const trimAfter = clip.sourceInFrames + dur;

  if (asset.kind === 'image') {
    return <Img src={staticFile(asset.src)} style={style} />;
  }

  return (
    <OffthreadVideo
      src={staticFile(asset.src)}
      trimBefore={trimBefore}
      trimAfter={trimAfter}
      muted
      style={style}
    />
  );
};
