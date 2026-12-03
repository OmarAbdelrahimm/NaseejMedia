import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { colors, fontFamily, hexToRgba } from '../lib/brand';
import { RTLText } from './RTLText';

/**
 * Original editorial context card. Used for narrator analysis or to make clear that
 * speakers are from different recordings — never to fabricate a quote or imply a
 * conversation that did not happen (master directive §6).
 */
export const ContextCard: React.FC<{
  textAr: string;
  durationInFrames: number;
  labelAr?: string;
  vertical?: boolean;
}> = ({ textAr, durationInFrames, labelAr = 'سياق تحريري من نسيج', vertical = false }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const opacity = interpolate(frame, [0, 10, durationInFrames - 10, durationInFrames], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const size = vertical ? Math.round(width * 0.052) : Math.round(height * 0.05);
  const labelSize = Math.round(size * 0.5);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: `linear-gradient(160deg, ${colors.charcoal} 0%, ${colors.charcoalSoft} 100%)`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: vertical ? '12% 8%' : '8% 14%',
        opacity,
      }}
    >
      <div style={{ width: 64, height: 4, background: colors.gold, borderRadius: 2, marginBottom: 28 }} />
      <RTLText fontFamily={fontFamily('body')} fontSize={labelSize} fontWeight={600} color={colors.teal} textAlign="center" style={{ marginBottom: 20, letterSpacing: 1 }}>
        {labelAr}
      </RTLText>
      <RTLText fontFamily={fontFamily('editorial')} fontSize={size} fontWeight={400} color={colors.ivory} lineHeight={1.7} textAlign="center">
        {textAr}
      </RTLText>
      <div style={{ marginTop: 28, padding: '6px 18px', borderRadius: 20, background: hexToRgba(colors.teal, 0.18), border: `1px solid ${hexToRgba(colors.teal, 0.4)}` }}>
        <RTLText fontFamily={fontFamily('kufi')} fontSize={Math.round(labelSize * 0.9)} fontWeight={500} color={colors.goldSoft} textAlign="center">
          نسيج | NASEEJ
        </RTLText>
      </div>
    </div>
  );
};
