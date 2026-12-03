import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { colors, fontFamily, hexToRgba } from '../lib/brand';
import { RTLText } from './RTLText';

/**
 * Subtle Arabic kinetic typography for important terms only (master directive §9).
 * Restrained spring; never decorative motion for its own sake.
 */
export const KineticType: React.FC<{
  textAr: string;
  durationInFrames: number;
  vertical?: boolean;
  accent?: 'gold' | 'teal';
}> = ({ textAr, durationInFrames, vertical = false, accent = 'gold' }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 110 } });
  const exit = interpolate(frame, [durationInFrames - 15, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const scale = interpolate(enter, [0, 1], [0.86, 1]);
  const color = accent === 'gold' ? colors.gold : colors.teal;
  const size = vertical ? Math.round(width * 0.085) : Math.round(height * 0.085);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: hexToRgba(colors.charcoal, 0.55),
        opacity: Math.min(enter, exit),
      }}
    >
      <div style={{ transform: `scale(${scale})`, textAlign: 'center', padding: '0 8%' }}>
        <RTLText fontFamily={fontFamily('display')} fontSize={size} fontWeight={800} color={color} lineHeight={1.3} textAlign="center">
          {textAr}
        </RTLText>
        <div style={{ height: 5, width: 120, background: colors.teal, margin: '24px auto 0', borderRadius: 3 }} />
      </div>
    </div>
  );
};
