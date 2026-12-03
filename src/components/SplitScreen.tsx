import React from 'react';
import { OffthreadVideo, staticFile, useVideoConfig } from 'remotion';
import type { Asset, Clip } from '../lib/timeline-schema';
import { colors, fontFamily } from '../lib/brand';
import { RTLText } from './RTLText';

/**
 * Split-screen for The Debate form — two competing views side by side, each with
 * attribution. Muted visuals; audio comes from the radio-edit master. Never implies
 * the speakers responded to each other (master directive §6).
 */
export const SplitScreen: React.FC<{
  left: { asset: Asset; clip: Clip; nameAr: string };
  right: { asset: Asset; clip: Clip; nameAr: string };
  vertical?: boolean;
}> = ({ left, right, vertical = false }) => {
  const { width, height } = useVideoConfig();
  const labelSize = vertical ? Math.round(width * 0.04) : Math.round(height * 0.035);

  const Pane: React.FC<{ side: { asset: Asset; clip: Clip; nameAr: string } }> = ({ side }) => (
    <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
      <OffthreadVideo
        src={staticFile(side.asset.src)}
        trimBefore={side.clip.sourceInFrames}
        trimAfter={side.clip.sourceInFrames + side.clip.durationInFrames}
        muted
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />
      <div style={{ position: 'absolute', bottom: 16, right: 16, left: 16 }}>
        <RTLText fontFamily={fontFamily('display')} fontSize={labelSize} fontWeight={700} color={colors.ivory} textAlign="right">
          {side.nameAr}
        </RTLText>
      </div>
    </div>
  );

  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: vertical ? 'column' : 'row', background: colors.charcoal }}>
      <Pane side={left} />
      <div style={{ width: vertical ? '100%' : 4, height: vertical ? 4 : '100%', background: colors.gold }} />
      <Pane side={right} />
    </div>
  );
};
