import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { LowerThirdSchema } from '../lib/timeline-schema';
import type { z } from 'zod';
import { colors, fontFamily, hexToRgba } from '../lib/brand';
import { RTLText } from './RTLText';

type LowerThird = z.infer<typeof LowerThirdSchema>;

/**
 * Source attribution lower third — speaker identity + source context, shown when
 * a speaker is first introduced (master directive §9). RTL, right-anchored.
 */
export const SourceLowerThird: React.FC<{
  lowerThird: LowerThird;
  vertical?: boolean;
}> = ({ lowerThird, vertical = false }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const show = lowerThird.showForFrames;

  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const exit = interpolate(frame, [show - 12, show], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacity = Math.min(enter, exit);
  const slide = interpolate(enter, [0, 1], [40, 0]);

  const nameSize = vertical ? Math.round(width * 0.05) : Math.round(height * 0.042);
  const ctxSize = Math.round(nameSize * 0.62);
  const right = Math.round(width * 0.05);
  // Sit clearly above the caption zone to avoid overlap (captions occupy the bottom band).
  const bottom = vertical ? Math.round(height * 0.28) : Math.round(height * 0.24);

  return (
    <div
      style={{
        position: 'absolute',
        right,
        bottom,
        opacity,
        transform: `translateX(${slide}px)`,
        display: 'flex',
        flexDirection: 'row-reverse',
        alignItems: 'stretch',
        gap: 14,
        maxWidth: Math.round(width * 0.6),
      }}
    >
      <div style={{ width: 6, background: colors.gold, borderRadius: 3 }} />
      <div
        style={{
          background: hexToRgba(colors.charcoal, 0.78),
          borderRadius: 10,
          padding: `${Math.round(nameSize * 0.3)}px ${Math.round(nameSize * 0.6)}px`,
        }}
      >
        <RTLText fontFamily={fontFamily('display')} fontSize={nameSize} fontWeight={700} color={colors.ivory} lineHeight={1.3}>
          {lowerThird.nameAr}
        </RTLText>
        {lowerThird.contextAr ? (
          <RTLText fontFamily={fontFamily('body')} fontSize={ctxSize} fontWeight={400} color={colors.goldSoft} lineHeight={1.35} style={{ marginTop: 4 }}>
            {lowerThird.contextAr}
          </RTLText>
        ) : null}
      </div>
    </div>
  );
};
