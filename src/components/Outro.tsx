import React from 'react';
import { Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { brand, colors, fontFamily } from '../lib/brand';
import { RTLText } from './RTLText';

/**
 * Optional short outro (≤ 3s). Slogan + proposed handle + emblem. No long sting.
 * Handle availability is unverified — displayed as the brand's proposed handle.
 */
export const Outro: React.FC<{ durationInFrames: number; vertical?: boolean }> = ({
  durationInFrames,
  vertical = false,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const opacity = interpolate(frame, [0, 12, durationInFrames - 8, durationInFrames], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const emblemSize = vertical ? Math.round(width * 0.22) : Math.round(height * 0.2);
  const sloganSize = vertical ? Math.round(width * 0.055) : Math.round(height * 0.05);
  const handleSize = Math.round(sloganSize * 0.6);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: colors.charcoal,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 22,
        opacity,
      }}
    >
      <Img
        src={staticFile('assets/brand/derived/emblem_bug_120.png')}
        style={{ width: emblemSize, height: emblemSize, borderRadius: emblemSize * 0.16 }}
      />
      <RTLText fontFamily={fontFamily('kufi')} fontSize={sloganSize} fontWeight={700} color={colors.ivory} textAlign="center">
        {brand.brand.sloganAr}
      </RTLText>
      <RTLText fontFamily={fontFamily('body')} fontSize={handleSize} fontWeight={500} color={colors.gold} textAlign="center">
        {/* Latin handle must be LTR-isolated so the @ stays on the left in an RTL context. */}
        <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{brand.brand.handle}</span>
      </RTLText>
    </div>
  );
};
