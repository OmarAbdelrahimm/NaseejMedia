import React, { useEffect, useState } from 'react';
import { continueRender, delayRender } from 'remotion';
import { FONT_FACES } from './fonts';

/**
 * Blocks the first rendered frame until every bundled Arabic font face is loaded,
 * so shaping/RTL never renders with a fallback face. Uses Remotion's delayRender.
 */
export const FontGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [handle] = useState(() => delayRender('Loading NASEEJ Arabic fonts'));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        await Promise.all(
          FONT_FACES.map((f) => document.fonts.load(`${f.weight} 48px "${f.family}"`)),
        );
        await document.fonts.ready;
      } catch {
        // Fonts are bundled; a load failure should not hang the render forever.
      }
      if (!cancelled) {
        setReady(true);
        continueRender(handle);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [handle]);

  return <>{ready ? children : null}</>;
};
