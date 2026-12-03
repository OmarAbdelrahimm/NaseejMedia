import React from 'react';
import { Img, staticFile, useVideoConfig } from 'remotion';
import { layout } from '../lib/brand';

/**
 * Subtle identity mark — small woven emblem bug in a corner, low opacity.
 * Used sparingly; never a full-frame logo or a long opening sting (directive §9).
 * Falls back to nothing if the derived brand export has not been imported yet.
 */
export const IdentityMark: React.FC<{ vertical?: boolean; src?: string }> = ({
  vertical = false,
  src = 'assets/brand/derived/emblem_bug_120.png',
}) => {
  const { width, height } = useVideoConfig();
  const size = vertical ? Math.round(width * 0.09) : Math.round(height * 0.075);
  const inset = Math.round(Math.min(width, height) * (layout.safeAreaPercent / 100));
  return (
    <Img
      src={staticFile(src)}
      style={{
        position: 'absolute',
        top: inset,
        left: inset,
        width: size,
        height: size,
        opacity: layout.identityMarkOpacity,
        borderRadius: size * 0.18,
      }}
    />
  );
};
