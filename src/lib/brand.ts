/**
 * Brand tokens — single source of truth loaded from config/brand.json.
 * Colors/typography are configurable per episode (master directive §2).
 * Proposed starting palette; replace with sampled values after kit import.
 */
import brandConfig from '../../config/brand.json';

export const brand = brandConfig;

export const colors = brandConfig.colors;

export type FontRole = 'display' | 'body' | 'editorial' | 'kufi';

export function fontFamily(role: FontRole): string {
  return `"${brandConfig.typography[role].family}", sans-serif`;
}

export function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const layout = brandConfig.layout;
export const motion = brandConfig.motion;

/** Safe-area inset in pixels for a given frame size. */
export function safeArea(width: number, height: number) {
  const pct = layout.safeAreaPercent / 100;
  return {
    x: Math.round(width * pct),
    y: Math.round(height * pct),
    width: Math.round(width * (1 - 2 * pct)),
    height: Math.round(height * (1 - 2 * pct)),
  };
}
