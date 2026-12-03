import fs from 'node:fs';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire } from 'node:module';
import { p } from './paths';

const execFileAsync = promisify(execFile);
const nodeRequire = createRequire(import.meta.url);

/**
 * Resolve FFmpeg/ffprobe for production scripts.
 *
 * Remotion's bundled ffmpeg (n7.1) is a filter-stripped build intended only for its
 * own rendering compositor — it lacks testsrc2/afade/sidechaincompress/ebur128/
 * select etc. Scripts therefore prefer the FULL static build shipped by
 * @ffmpeg-installer/ffmpeg (restored by `npm install`). Remotion still uses its own
 * bundled binary internally when rendering; that path is unaffected.
 *
 * ffprobe only reads metadata, so the ffprobe-static build is sufficient.
 */
function resolveBin(name: 'ffmpeg' | 'ffprobe'): string {
  if (name === 'ffmpeg') {
    const installer = nodeRequire('@ffmpeg-installer/ffmpeg') as { path: string };
    if (fs.existsSync(installer.path)) return installer.path;
    const vendor = p('vendor', 'ffmpeg');
    if (fs.existsSync(vendor)) return vendor;
    try {
      const exe = execFileSync('python3', ['-c', 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'])
        .toString().trim();
      if (exe && fs.existsSync(exe)) return exe;
    } catch {
      // imageio-ffmpeg not installed; fall through.
    }
  } else {
    const probe = nodeRequire('ffprobe-static') as { path: string };
    if (fs.existsSync(probe.path)) return probe.path;
  }
  const candidates = [
    p('node_modules', '@remotion', 'compositor-linux-x64-gnu', name),
    p('node_modules', '@remotion', 'compositor-linux-x64-musl', name),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  if (name === 'ffmpeg') {
    const installer = nodeRequire('@ffmpeg-installer/ffmpeg') as { path: string };
    return installer.path;
  }
  throw new Error('No ffprobe binary found');
}

export const FFMPEG = resolveBin('ffmpeg');
export const FFPROBE = resolveBin('ffprobe');

export interface RunResult {
  stdout: string;
  stderr: string;
}

export async function run(bin: string, args: string[], timeoutMs = 600000): Promise<RunResult> {
  try {
    const { stdout, stderr } = await execFileAsync(bin, args, {
      maxBuffer: 64 * 1024 * 1024,
      timeout: timeoutMs,
    });
    return { stdout: stdout.toString(), stderr: stderr.toString() };
  } catch (err) {
    const e = err as { stdout?: Buffer; stderr?: Buffer; message: string };
    const stderr = e.stderr?.toString() ?? '';
    throw new Error(`${path.basename(bin)} failed: ${e.message}\n${stderr.slice(-4000)}`);
  }
}

export interface ProbeStream {
  codec_type: string;
  codec_name?: string;
  width?: number;
  height?: number;
  r_frame_rate?: string;
  avg_frame_rate?: string;
  duration?: string;
  sample_rate?: string;
  channels?: number;
  channel_layout?: string;
}

export interface ProbeResult {
  format: { duration?: string; size?: string; bit_rate?: string; format_name?: string };
  streams: ProbeStream[];
}

export async function probe(file: string): Promise<ProbeResult> {
  const { stdout } = await run(FFPROBE, [
    '-v', 'quiet',
    '-print_format', 'json',
    '-show_format',
    '-show_streams',
    file,
  ]);
  return JSON.parse(stdout) as ProbeResult;
}

export function videoStream(pr: ProbeResult): ProbeStream | undefined {
  return pr.streams.find((s) => s.codec_type === 'video');
}
export function audioStream(pr: ProbeResult): ProbeStream | undefined {
  return pr.streams.find((s) => s.codec_type === 'audio');
}

export function parseFps(rate?: string): number {
  if (!rate) return 0;
  const [n, d] = rate.split('/').map(Number);
  return d ? n / d : n;
}

/** Full decode check — surfaces corrupt/missing frames. Returns decoder errors. */
export async function fullDecode(file: string): Promise<string> {
  const { stderr } = await run(FFMPEG, ['-v', 'error', '-i', file, '-f', 'null', '-']);
  return stderr.trim();
}

/** Measure integrated loudness + true peak via ebur128. */
export async function measureLoudness(file: string): Promise<{ integrated: number; truePeak: number; lra: number }> {
  const { stderr } = await run(FFMPEG, ['-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-']);
  const grab = (label: string): number => {
    const re = new RegExp(`${label}:\\s*(-?[\\d.]+)`, 'g');
    const matches = [...stderr.matchAll(re)];
    const last = matches[matches.length - 1];
    return last ? parseFloat(last[1]) : NaN;
  };
  const integrated = grab('I');
  const truePeak = grab('Peak');
  const lra = grab('LRA');
  return { integrated, truePeak, lra };
}
