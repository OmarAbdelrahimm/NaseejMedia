/**
 * Technical quality control for a rendered master (master directive §10).
 * Usage: tsx scripts/qc.ts <timeline.json> <video.mp4> [--vertical]
 *
 * Runs ffprobe checks, full decode, loudness/true-peak measurement, extracts
 * representative frames for visual inspection, and checks rights status.
 * Editorial/semantic QC and listening QC remain owner/agent review tasks and are
 * reported as UNVERIFIED here — a successful render is not editorial acceptance.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseTimeline } from '../src/lib/timeline-schema';
import { framesToSec } from '../src/lib/timing';
import { probe, videoStream, audioStream, parseFps, fullDecode, measureLoudness, run, FFMPEG } from './lib/ffmpeg';
import { p, ensureDir } from './lib/paths';
import { writeJson, writeText, checksToMarkdown, overallStatus, type Check } from './lib/report';

async function main() {
  const args = process.argv.slice(2);
  const file = args[0];
  const video = args[1];
  const vertical = args.includes('--vertical');
  if (!file || !video) {
    console.error('Usage: tsx scripts/qc.ts <timeline.json> <video.mp4> [--vertical]');
    process.exit(2);
  }
  const tl = parseTimeline(JSON.parse(fs.readFileSync(file, 'utf8')));
  const qcCfg = JSON.parse(fs.readFileSync(p('config', 'qc.json'), 'utf8'));
  const checks: Check[] = [];

  const pr = await probe(video);
  const v = videoStream(pr);
  const a = audioStream(pr);

  const expW = vertical ? 1080 : tl.episode.width;
  const expH = vertical ? 1920 : tl.episode.height;
  checks.push({
    name: 'dimensions',
    status: v && v.width === expW && v.height === expH ? 'PASS' : 'FAIL',
    detail: `${v?.width}x${v?.height} (expected ${expW}x${expH})`,
  });

  const fps = parseFps(v?.avg_frame_rate ?? v?.r_frame_rate);
  checks.push({
    name: 'frame-rate',
    status: Math.abs(fps - tl.episode.fps) <= qcCfg.video.fpsTolerance ? 'PASS' : 'FAIL',
    detail: `${fps.toFixed(3)} fps (expected ${tl.episode.fps})`,
  });

  const dur = parseFloat(pr.format.duration ?? '0');
  const expDur = framesToSec(tl.episode.durationInFrames, tl.episode.fps);
  checks.push({
    name: 'duration',
    status: Math.abs(dur - expDur) <= qcCfg.video.durationToleranceSec ? 'PASS' : 'FAIL',
    detail: `${dur.toFixed(3)}s (expected ${expDur.toFixed(3)}s)`,
  });

  checks.push({ name: 'video-codec', status: v?.codec_name === qcCfg.video.codec ? 'PASS' : 'FAIL', detail: `${v?.codec_name}` });
  checks.push({ name: 'audio-track', status: a && a.codec_name === qcCfg.video.audioCodec ? 'PASS' : 'FAIL', detail: a ? `${a.codec_name} ${a.sample_rate}Hz ${a.channels}ch` : 'NONE' });

  const decodeErrors = await fullDecode(video);
  checks.push({ name: 'full-decode', status: decodeErrors.length === 0 ? 'PASS' : 'FAIL', detail: decodeErrors.length === 0 ? 'no decoder errors' : decodeErrors.slice(0, 300) });

  const loud = await measureLoudness(video);
  const iPass = Math.abs(loud.integrated - qcCfg.loudness.targetIntegratedLufs) <= qcCfg.loudness.integratedTolerance;
  const tpPass = loud.truePeak <= qcCfg.loudness.maxTruePeakDbtp + 0.1;
  checks.push({ name: 'loudness-integrated', status: iPass ? 'PASS' : 'PARTIAL', detail: `${loud.integrated.toFixed(2)} LUFS (target ${qcCfg.loudness.targetIntegratedLufs}±${qcCfg.loudness.integratedTolerance})` });
  checks.push({ name: 'true-peak', status: tpPass ? 'PASS' : 'PARTIAL', detail: `${loud.truePeak.toFixed(2)} dBTP (max ${qcCfg.loudness.maxTruePeakDbtp})` });

  const rightsBlocked = tl.assets.filter((x) => qcCfg.rights.blockPublicationOn.includes(x.rights));
  const reviewOnly = rightsBlocked.length > 0 || tl.episode.reviewOnly;
  checks.push({
    name: 'rights',
    status: rightsBlocked.length > 0 ? 'PARTIAL' : 'PASS',
    detail: rightsBlocked.length > 0 ? `${rightsBlocked.length} pending/rejected → ${qcCfg.rights.reviewOnlyLabel}` : 'clear for publication review',
  });

  const captionCount = tl.clips.flatMap((c) => c.captions ?? []).length;
  checks.push({ name: 'captions-present', status: captionCount > 0 ? 'PASS' : 'PARTIAL', detail: `${captionCount} caption cues in timeline` });

  // Extract representative frames for visual inspection (Arabic shaping, framing, cuts).
  const framesDir = p('episodes', tl.episode.id, 'qc', 'frames', vertical ? 'vertical' : 'horizontal');
  ensureDir(framesDir);
  // Sample mid-clip frames (not fade-in starts) so evidence shows actual content.
  const mids = tl.clips
    .filter((c) => ['a-roll', 'b-roll', 'card', 'typography', 'outro'].includes(c.kind))
    .map((c) => c.timelineInFrames + Math.floor(c.durationInFrames / 2));
  const captionMid = tl.clips.flatMap((c) => c.captions ?? []).map((c) => Math.floor((c.startFrame + c.endFrame) / 2));
  const frameSet = [...new Set([...mids, ...captionMid, tl.episode.durationInFrames - 15])]
    .filter((f) => f >= 0 && f < tl.episode.durationInFrames)
    .slice(0, qcCfg.frames.maxExtracted);
  const extracted: string[] = [];
  for (const f of frameSet) {
    const out = path.join(framesDir, `frame_${String(f).padStart(5, '0')}.png`);
    await run(FFMPEG, ['-y', '-i', video, '-vf', `select=eq(n\\,${f})`, '-frames:v', '1', out]);
    extracted.push(out);
  }
  checks.push({ name: 'frame-extraction', status: extracted.length > 0 ? 'PASS' : 'FAIL', detail: `${extracted.length} frames → ${framesDir}` });

  checks.push({ name: 'listening-qc', status: 'UNVERIFIED', detail: 'agent cannot audition audio; owner review required' });
  checks.push({ name: 'editorial-semantic-qc', status: 'UNVERIFIED', detail: 'requires human/agent editorial review of meaning, fairness, attribution' });

  const status = overallStatus(checks);
  const report = { status, reviewOnly, video, checks, loudness: loud, extractedFrames: extracted, generatedAt: new Date().toISOString() };
  const base = p('episodes', tl.episode.id, 'qc', vertical ? 'qc_vertical' : 'qc_horizontal');
  writeJson(base + '.json', report);
  writeText(base + '.md', checksToMarkdown(`QC — ${tl.episode.id} (${vertical ? '9:16' : '16:9'})`, checks,
    reviewOnly ? `**${qcCfg.rights.reviewOnlyLabel}** — unresolved rights; not publication-ready.` : undefined));

  console.log(`QC ${status}${reviewOnly ? ' (REVIEW ONLY)' : ''}: ${video}`);
  for (const c of checks) console.log(`  [${c.status}] ${c.name}: ${c.detail}`);
  process.exit(status === 'FAIL' ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
