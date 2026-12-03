/**
 * Audio-first Radio Edit (master directive §8 — mandatory before visual master).
 * Usage: tsx scripts/radio-edit.ts <timeline.json>
 *
 * Assembles dialogue / music / SFX stems from source assets per the frame-accurate
 * timeline, ducks music under dialogue, mixes, and normalizes to the internal
 * loudness target with a two-pass loudnorm. Outputs radio_edit.wav, stems,
 * music_cue_sheet.csv and a measured loudness report.
 *
 * The visual master later plays radio_edit.wav as its single audio track.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseTimeline, type Clip, type Timeline } from '../src/lib/timeline-schema';
import { framesToSec } from '../src/lib/timing';
import { FFMPEG, run, measureLoudness } from './lib/ffmpeg';
import { resolveAssetSrc, p, ensureDir } from './lib/paths';
import { writeJson, writeText } from './lib/report';

const TARGET_I = -14;
const TARGET_TP = -1;
const TARGET_LRA = 11;
const SR = 48000;

function stemDir(tl: Timeline): string {
  return p('episodes', tl.episode.id, 'audio', 'stems');
}
function audioDir(tl: Timeline): string {
  return p('episodes', tl.episode.id, 'audio');
}

function selectAudio(tl: Timeline, kinds: string[]): Clip[] {
  return tl.clips.filter((c) => kinds.includes(c.kind) && !c.audio?.muted);
}

async function silence(outFile: string, durSec: number): Promise<void> {
  await run(FFMPEG, ['-y', '-f', 'lavfi', '-i', `anullsrc=r=${SR}:cl=stereo`, '-t', String(durSec), '-c:a', 'pcm_s16le', outFile]);
}

async function buildStem(tl: Timeline, clips: Clip[], outFile: string): Promise<void> {
  const fps = tl.episode.fps;
  const totalDur = framesToSec(tl.episode.durationInFrames, fps);
  ensureDir(path.dirname(outFile));
  if (clips.length === 0) {
    await silence(outFile, totalDur);
    return;
  }
  const inputs: string[] = [];
  const filters: string[] = [];
  const labels: string[] = [];
  clips.forEach((c, i) => {
    const asset = tl.assets.find((a) => a.id === c.assetId);
    if (!asset) throw new Error(`clip ${c.id}: missing asset ${c.assetId}`);
    inputs.push('-i', resolveAssetSrc(asset.src));
    const start = framesToSec(c.sourceInFrames, fps).toFixed(6);
    const end = framesToSec(c.sourceInFrames + c.durationInFrames, fps).toFixed(6);
    const dur = framesToSec(c.durationInFrames, fps);
    const delayMs = Math.round(framesToSec(c.timelineInFrames, fps) * 1000);
    const gain = c.audio?.gainDb ?? 0;
    const fin = framesToSec(c.audio?.fadeInFrames ?? 0, fps);
    const fout = framesToSec(c.audio?.fadeOutFrames ?? 0, fps);
    let chain = `[${i}:a]atrim=start=${start}:end=${end},asetpts=PTS-STARTPTS,aresample=${SR},aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${gain}dB`;
    if (fin > 0) chain += `,afade=t=in:st=0:d=${fin.toFixed(6)}`;
    if (fout > 0) chain += `,afade=t=out:st=${Math.max(0, dur - fout).toFixed(6)}:d=${fout.toFixed(6)}`;
    chain += `,adelay=${delayMs}|${delayMs}[a${i}]`;
    filters.push(chain);
    labels.push(`[a${i}]`);
  });
  // volume=N compensates amix's default 1/N normalization (older FFmpeg lacks normalize=0).
  filters.push(`${labels.join('')}amix=inputs=${clips.length}:duration=longest:dropout_transition=0,volume=${clips.length}[mix]`);
  filters.push(`[mix]apad=whole_len=${Math.round(totalDur * SR)},atrim=0:${totalDur.toFixed(6)},asetpts=PTS-STARTPTS[out]`);
  await run(FFMPEG, ['-y', ...inputs, '-filter_complex', filters.join(';'), '-map', '[out]', '-ar', String(SR), '-c:a', 'pcm_s16le', outFile]);
}

async function duckMusic(musicFile: string, dialogueFile: string, outFile: string): Promise<void> {
  await run(FFMPEG, [
    '-y', '-i', musicFile, '-i', dialogueFile,
    '-filter_complex', '[0:a][1:a]sidechaincompress=threshold=0.04:ratio=8:attack=20:release=350:makeup=1[duck]',
    '-map', '[duck]', '-ar', String(SR), '-c:a', 'pcm_s16le', outFile,
  ]);
}

async function mixStems(files: string[], outFile: string, durSec: number): Promise<void> {
  const inputs: string[] = [];
  files.forEach((f) => inputs.push('-i', f));
  const labels = files.map((_, i) => `[${i}:a]`).join('');
  const filter = `${labels}amix=inputs=${files.length}:duration=longest:dropout_transition=0,volume=${files.length}[mix];[mix]apad=whole_len=${Math.round(durSec * SR)},atrim=0:${durSec.toFixed(6)},asetpts=PTS-STARTPTS[out]`;
  await run(FFMPEG, ['-y', ...inputs, '-filter_complex', filter, '-map', '[out]', '-ar', String(SR), '-c:a', 'pcm_s16le', outFile]);
}

async function loudnormTwoPass(inFile: string, outFile: string): Promise<Record<string, number>> {
  const pass1 = await run(FFMPEG, ['-i', inFile, '-af', `loudnorm=I=${TARGET_I}:TP=${TARGET_TP}:LRA=${TARGET_LRA}:print_format=json`, '-f', 'null', '-']);
  const jsonMatch = pass1.stderr.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/);
  if (!jsonMatch) throw new Error('loudnorm pass1 produced no measurement JSON');
  const m = JSON.parse(jsonMatch[0]) as Record<string, string>;
  await run(FFMPEG, [
    '-y', '-i', inFile,
    '-af', `loudnorm=I=${TARGET_I}:TP=${TARGET_TP}:LRA=${TARGET_LRA}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true:print_format=summary`,
    '-ar', String(SR), '-c:a', 'pcm_s16le', outFile,
  ]);
  return {
    input_i: parseFloat(m.input_i), input_tp: parseFloat(m.input_tp),
    input_lra: parseFloat(m.input_lra), input_thresh: parseFloat(m.input_thresh),
    target_offset: parseFloat(m.target_offset),
  };
}

async function main() {
  const file = process.argv[2];
  if (!file) {
    console.error('Usage: tsx scripts/radio-edit.ts <timeline.json>');
    process.exit(2);
  }
  const tl = parseTimeline(JSON.parse(fs.readFileSync(file, 'utf8')));
  const fps = tl.episode.fps;
  const totalDur = framesToSec(tl.episode.durationInFrames, fps);
  const aDir = audioDir(tl);
  const sDir = stemDir(tl);
  ensureDir(aDir);
  ensureDir(sDir);

  const dialogueClips = selectAudio(tl, ['a-roll', 'vo']);
  const musicClips = selectAudio(tl, ['music']);
  const sfxClips = selectAudio(tl, ['sfx']);

  console.log(`Radio edit: ${dialogueClips.length} dialogue, ${musicClips.length} music, ${sfxClips.length} sfx clips`);

  const dialogueStem = path.join(sDir, 'dialogue.wav');
  const musicRaw = path.join(sDir, 'music_raw.wav');
  const musicStem = path.join(sDir, 'music.wav');
  const sfxStem = path.join(sDir, 'sfx.wav');

  await buildStem(tl, dialogueClips, dialogueStem);
  await buildStem(tl, musicClips, musicRaw);
  if (musicClips.length > 0 && dialogueClips.length > 0) {
    await duckMusic(musicRaw, dialogueStem, musicStem);
  } else {
    fs.copyFileSync(musicRaw, musicStem);
  }
  await buildStem(tl, sfxClips, sfxStem);

  const premaster = path.join(sDir, 'premaster.wav');
  await mixStems([dialogueStem, musicStem, sfxStem], premaster, totalDur);

  const radioEdit = path.join(aDir, 'radio_edit.wav');
  const measured = await loudnormTwoPass(premaster, radioEdit);
  const finalLoudness = await measureLoudness(radioEdit);

  // Listening MP3 for quick review.
  await run(FFMPEG, ['-y', '-i', radioEdit, '-c:a', 'libmp3lame', '-b:a', '192k', path.join(aDir, 'radio_edit_preview.mp3')]);

  // Music cue sheet.
  const cueRows = [['cue_id', 'asset_id', 'start_frame', 'end_frame', 'start_tc', 'end_tc', 'gain_db', 'intent_ar']];
  for (const cue of tl.musicCues) {
    cueRows.push([cue.id, cue.assetId, String(cue.startFrame), String(cue.endFrame),
      (cue.startFrame / fps).toFixed(3), (cue.endFrame / fps).toFixed(3),
      String(cue.gainDb ?? ''), cue.intentAr]);
  }
  writeText(path.join(aDir, 'music_cue_sheet.csv'), cueRows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n') + '\n');

  const loudnessReport = {
    targets: { integrated: TARGET_I, truePeak: TARGET_TP, lra: TARGET_LRA },
    premasterMeasured: measured,
    finalMeasured: finalLoudness,
    integratedPass: Math.abs(finalLoudness.integrated - TARGET_I) <= 1,
    truePeakPass: finalLoudness.truePeak <= TARGET_TP + 0.1,
    listeningQc: 'UNVERIFIED — agent cannot audition audio; owner review required',
  };
  writeJson(path.join(aDir, 'loudness_report.json'), loudnessReport);

  console.log(`radio_edit.wav → ${radioEdit}`);
  console.log(`Final loudness: I=${finalLoudness.integrated.toFixed(2)} LUFS, TP=${finalLoudness.truePeak.toFixed(2)} dBTP, LRA=${finalLoudness.lra.toFixed(2)}`);
  console.log(`Stems: ${sDir}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
