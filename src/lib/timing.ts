/**
 * Frame-accurate timing utilities.
 * The timeline contract stores ALL positions as integer frames (master directive §3).
 * Seconds exist only at the FFmpeg boundary and in human-facing reports.
 */

export const DEFAULT_FPS = 30;

export function secToFrames(sec: number, fps: number = DEFAULT_FPS): number {
  return Math.round(sec * fps);
}

export function framesToSec(frames: number, fps: number = DEFAULT_FPS): number {
  return frames / fps;
}

/** HH:MM:SS.mmm — used for SRT and reports. */
export function framesToTimecode(frames: number, fps: number = DEFAULT_FPS): string {
  const totalMs = Math.round((frames / fps) * 1000);
  const ms = totalMs % 1000;
  const totalSec = Math.floor(totalMs / 1000);
  const s = totalSec % 60;
  const m = Math.floor(totalSec / 60) % 60;
  const h = Math.floor(totalSec / 3600);
  const pad = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}.${pad(ms, 3)}`;
}

/** SRT timestamp: HH:MM:SS,mmm */
export function framesToSrtTime(frames: number, fps: number = DEFAULT_FPS): string {
  return framesToTimecode(frames, fps).replace('.', ',');
}

/** Parse HH:MM:SS.mmm or MM:SS.mmm or SS.mmm into seconds. */
export function parseTimecode(tc: string): number {
  const parts = tc.trim().split(':').map(Number);
  if (parts.some((n) => Number.isNaN(n))) {
    throw new Error(`Invalid timecode: ${tc}`);
  }
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}

export function timecodeToFrames(tc: string, fps: number = DEFAULT_FPS): number {
  return secToFrames(parseTimecode(tc), fps);
}

/** Clamp a frame index into [0, duration-1]. */
export function clampFrame(frame: number, durationInFrames: number): number {
  return Math.max(0, Math.min(durationInFrames - 1, Math.floor(frame)));
}

/** Linear interpolation between two frame-keyed values (clamped). */
export function frameInterpolate(
  frame: number,
  inputRange: [number, number],
  outputRange: [number, number],
): number {
  const [i0, i1] = inputRange;
  const [o0, o1] = outputRange;
  if (i1 === i0) return o0;
  const t = Math.max(0, Math.min(1, (frame - i0) / (i1 - i0)));
  return o0 + (o1 - o0) * t;
}
