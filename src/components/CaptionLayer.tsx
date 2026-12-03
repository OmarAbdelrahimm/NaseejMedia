import React from 'react';
import { useVideoConfig } from 'remotion';
import type { Caption } from '../lib/timeline-schema';
import { colors, fontFamily, hexToRgba, layout } from '../lib/brand';
import { RTLText } from './RTLText';

/**
 * Arabic caption layer — RTL, shaped, readable, within safe areas, max 2 lines.
 * Captions are manually corrected (never raw ASR) per master directive §9.
 */
export const CaptionLayer: React.FC<{
  captions: Caption[];
  absoluteFrame: number;
  vertical?: boolean;
}> = ({ captions, absoluteFrame, vertical = false }) => {
  const { width, height } = useVideoConfig();
  const active = captions.find(
    (c) => absoluteFrame >= c.startFrame && absoluteFrame < c.endFrame,
  );
  if (!active) return null;

  const fontSize = vertical ? Math.round(width * 0.045) : Math.round(height * 0.038);
  const bottomPct = vertical ? layout.captionBottomPercent + 6 : layout.captionBottomPercent;
  const maxWidth = Math.round(width * (vertical ? 0.9 : 0.7));

  return (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        transform: 'translateX(-50%)',
        bottom: `${bottomPct}%`,
        maxWidth,
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          background: hexToRgba(colors.charcoal, 0.72),
          borderRadius: 12,
          padding: `${Math.round(fontSize * 0.35)}px ${Math.round(fontSize * 0.7)}px`,
          borderRight: `4px solid ${colors.gold}`,
        }}
      >
        <RTLText
          fontFamily={fontFamily('body')}
          fontSize={fontSize}
          fontWeight={500}
          color={colors.ivory}
          lineHeight={1.45}
          textAlign="center"
          style={{
            display: '-webkit-box',
            WebkitLineClamp: layout.captionMaxLines,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {active.textAr}
        </RTLText>
      </div>
    </div>
  );
};
