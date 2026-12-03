/**
 * End-to-end technical smoke test (master directive §3).
 * Usage: tsx scripts/smoke.ts
 *
 * Uses ONLY original, locally synthesized placeholder material — no source quotes,
 * no fake pilot, no unapproved excerpts. Exercises: brand import, placeholder
 * generation, schema validation, audio-first radio edit, Remotion rendering in both
 * 16:9 and 9:16, Arabic SRT export, and technical QC with frame extraction.
 *
 * Every step invokes the real production CLI so the result is reproducible.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { FFMPEG, run } from './lib/ffmpeg';
import { p, ensureDir, episodeDir } from './lib/paths';
import { writeJson, writeText } from './lib/report';
import type { Timeline } from '../src/lib/timeline-schema';

const ID = 'SMOKE-000';
const FPS = 30;

function step(script: string, args: string[]): void {
  console.log(`\n──────── ${script} ${args.join(' ')}`);
  execFileSync(process.execPath, ['--import', 'tsx', p('scripts', script), ...args], {
    stdio: 'inherit',
    cwd: p(),
  });
}

async function generatePlaceholders(): Promise<void> {
  const inbox = path.join(episodeDir(ID), 'inbox');
  ensureDir(inbox);
  const meta = 'title=PLACEHOLDER - original synthetic test material, not a real source';

  const jobs: Array<{ file: string; args: string[] }> = [
    {
      file: 'S01_Placeholder_A.mp4',
      args: ['-f', 'lavfi', '-i', 'testsrc2=size=1280x720:rate=30', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000',
        '-t', '5', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-shortest', '-metadata', meta],
    },
    {
      file: 'S02_Placeholder_B.mp4',
      args: ['-f', 'lavfi', '-i', 'smptebars=size=1280x720:rate=30', '-f', 'lavfi', '-i', 'sine=frequency=660:sample_rate=48000',
        '-t', '5', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-shortest', '-metadata', meta],
    },
    {
      file: 'B01_Placeholder_Broll.mp4',
      args: ['-f', 'lavfi', '-i', 'testsrc=size=1280x720:rate=30', '-t', '6',
        '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-an', '-metadata', meta],
    },
    {
      file: 'M01_Placeholder_Score.wav',
      args: ['-f', 'lavfi', '-i', 'sine=frequency=220:sample_rate=48000', '-f', 'lavfi', '-i', 'sine=frequency=277:sample_rate=48000',
        '-f', 'lavfi', '-i', 'sine=frequency=330:sample_rate=48000', '-filter_complex',
        '[0:a][1:a][2:a]amix=inputs=3:dropout_transition=0,volume=3,tremolo=f=0.3:d=0.6,lowpass=f=1200,volume=0.5', '-t', '14', '-c:a', 'pcm_s16le'],
    },
    {
      file: 'SFX01_Placeholder.wav',
      args: ['-f', 'lavfi', '-i', 'sine=frequency=880:sample_rate=48000', '-af',
        'afade=t=in:d=0.02,afade=t=out:st=0.45:d=0.15,volume=0.6', '-t', '0.6', '-c:a', 'pcm_s16le'],
    },
  ];

  for (const job of jobs) {
    const out = path.join(inbox, job.file);
    if (fs.existsSync(out)) {
      console.log(`placeholder exists, skipping: ${job.file}`);
      continue;
    }
    await run(FFMPEG, ['-y', ...job.args, out]);
    console.log(`generated placeholder: ${job.file}`);
  }
}

function baseTimeline(): Timeline {
  const inbox = `episodes/${ID}/inbox`;
  return {
    episode: {
      id: ID,
      titleAr: 'معاينة تقنية — نسيج',
      titleEn: 'NASEEJ technical smoke test',
      fps: FPS,
      width: 1920,
      height: 1080,
      durationInFrames: 510,
      form: 'hybrid',
      thesisAr: 'اختبار تقني للبنية التحتية فقط — ليس حلقة حقيقية ولا اقتباسات معتمدة',
      reviewOnly: true,
    },
    assets: [
      { id: 'S01', kind: 'video', src: `${inbox}/S01_Placeholder_A.mp4`, sourceInFrames: 0, sourceOutFrames: 150, rights: 'placeholder', placeholder: true, provenance: 'synthetic testsrc2 + 440Hz tone' },
      { id: 'S02', kind: 'video', src: `${inbox}/S02_Placeholder_B.mp4`, sourceInFrames: 0, sourceOutFrames: 150, rights: 'placeholder', placeholder: true, provenance: 'synthetic smptebars + 660Hz tone' },
      { id: 'B01', kind: 'video', src: `${inbox}/B01_Placeholder_Broll.mp4`, sourceInFrames: 0, sourceOutFrames: 180, rights: 'placeholder', placeholder: true, provenance: 'synthetic gradients, silent' },
      { id: 'M01', kind: 'audio', src: `${inbox}/M01_Placeholder_Score.wav`, sourceInFrames: 0, sourceOutFrames: 420, rights: 'placeholder', placeholder: true, provenance: 'synthetic ambient chord pad' },
      { id: 'SFX01', kind: 'audio', src: `${inbox}/SFX01_Placeholder.wav`, sourceInFrames: 0, sourceOutFrames: 18, rights: 'placeholder', placeholder: true, provenance: 'synthetic 880Hz blip' },
      { id: 'emblem', kind: 'image', src: 'assets/brand/masters/emblem_master.png', rights: 'owned', provenance: 'NASEEJ brand kit' },
    ],
    speakers: [
      { id: 'sp1', nameAr: 'متحدث تجريبي أول', role: 'placeholder' },
      { id: 'sp2', nameAr: 'متحدث تجريبي ثانٍ', role: 'placeholder' },
    ],
    tracks: [
      { id: 'v1', kind: 'video', role: 'dialogue' },
      { id: 'm1', kind: 'audio', role: 'music' },
      { id: 's1', kind: 'audio', role: 'sfx' },
    ],
    clips: [
      {
        id: 'card-1', trackId: 'v1', assetId: 'emblem', kind: 'card', timelineInFrames: 0, durationInFrames: 60, sourceInFrames: 0,
        textAr: 'دي معاينة تقنية أصلية من نسيج لاختبار النظام. مش حلقة حقيقية، ومفيش اقتباسات من متحدثين حقيقيين.', editorial: true,
      },
      {
        id: 'S01', trackId: 'v1', assetId: 'S01', kind: 'a-roll', speakerId: 'sp1', timelineInFrames: 60, durationInFrames: 120, sourceInFrames: 0,
        audio: { gainDb: 0, fadeInFrames: 3, fadeOutFrames: 3 },
        lowerThird: { nameAr: 'متحدث تجريبي أول', contextAr: 'مصدر تجريبي مُصنّع — ليس اقتباسًا حقيقيًا', showForFrames: 90 },
        captions: [{ startFrame: 60, endFrame: 180, textAr: 'دي جملة تجريبية أصلية لاختبار التشكيل العربي والاتجاه من اليمين لليسار.', speakerId: 'sp1' }],
      },
      {
        id: 'B01', trackId: 'v1', assetId: 'B01', kind: 'b-roll', timelineInFrames: 180, durationInFrames: 90, sourceInFrames: 0,
        transitionIn: { type: 'dissolve', durationFrames: 12, reason: 'انتقال مُبرَّر من المتحدث إلى لقطة توضيحية مع استمرار الموسيقى' },
        motion: { type: 'ken-burns', fromScale: 1.0, toScale: 1.06, reason: 'حركة هادئة لإضافة عمق بصري دون تشتيت' },
      },
      {
        id: 'S02', trackId: 'v1', assetId: 'S02', kind: 'a-roll', speakerId: 'sp2', timelineInFrames: 270, durationInFrames: 120, sourceInFrames: 0,
        transitionIn: { type: 'cut', durationFrames: 0, reason: 'قطع مباشر لأن المتحدث الثاني يضيف زاوية جديدة بدلًا من التكرار' },
        audio: { gainDb: 0, fadeInFrames: 3, fadeOutFrames: 3 },
        lowerThird: { nameAr: 'متحدث تجريبي ثانٍ', contextAr: 'مصدر تجريبي مُصنّع — ليس اقتباسًا حقيقيًا', showForFrames: 90 },
        captions: [{ startFrame: 270, endFrame: 390, textAr: 'وهنا جملة تانية بتختبر الخطوط والألوان والمسافات الآمنة في الإطار.', speakerId: 'sp2' }],
      },
      {
        id: 'typo-1', trackId: 'v1', assetId: 'emblem', kind: 'typography', timelineInFrames: 390, durationInFrames: 60, sourceInFrames: 0,
        textAr: 'المعنى', editorial: true,
      },
      {
        id: 'outro-1', trackId: 'v1', assetId: 'emblem', kind: 'outro', timelineInFrames: 450, durationInFrames: 60, sourceInFrames: 0,
      },
      {
        id: 'music-1', trackId: 'm1', assetId: 'M01', kind: 'music', timelineInFrames: 60, durationInFrames: 390, sourceInFrames: 0,
        audio: { gainDb: -18, fadeInFrames: 30, fadeOutFrames: 30, duckUnderTrackId: 'v1', duckAmountDb: -6 },
      },
      {
        id: 'sfx-1', trackId: 's1', assetId: 'SFX01', kind: 'sfx', timelineInFrames: 174, durationInFrames: 18, sourceInFrames: 0,
        audio: { gainDb: -6 },
      },
    ],
    semanticLinks: [
      {
        fromClipId: 'S01', toClipId: 'S02', relationship: 'explains',
        outgoingPhraseAr: 'جملة تجريبية أولى', incomingPhraseAr: 'جملة تجريبية ثانية',
        rationaleAr: 'رابط دلالي تجريبي لاختبار بنية التسلسل الدلالي',
        riskAr: 'لا يوجد خطر تضليل — كل المادة أصلية مُصنّعة',
      },
    ],
    musicCues: [
      { id: 'mc1', assetId: 'M01', startFrame: 60, endFrame: 450, intentAr: 'خلفية موسيقية تجريبية هادئة تتصاعد ثم تنحسر', gainDb: -18 },
    ],
  };
}

async function main() {
  const started = Date.now();
  ensureDir(episodeDir(ID));
  for (const sub of ['research', 'inbox', 'editorial', 'audio', 'visual', 'timeline', 'renders', 'qc', 'subtitles']) {
    ensureDir(path.join(episodeDir(ID), sub));
  }

  // 1. Brand import (idempotent).
  step('import-brand.ts', []);

  // 2. Original placeholders.
  await generatePlaceholders();

  // 3. Base timeline → radio edit (audio-first).
  const base = baseTimeline();
  const basePath = p('episodes', ID, 'timeline', 'smoke_base.json');
  writeJson(basePath, base);
  step('radio-edit.ts', [basePath]);

  // 4. Final timeline adds the radio-edit master audio asset.
  const final: Timeline = {
    ...base,
    episode: { ...base.episode, masterAudioAssetId: 'master' },
    assets: [...base.assets, {
      id: 'master', kind: 'audio', src: `episodes/${ID}/audio/radio_edit.wav`,
      rights: 'placeholder', placeholder: true, provenance: 'rendered radio edit master',
    }],
  };
  const finalPath = p('episodes', ID, 'timeline', 'smoke.json');
  writeJson(finalPath, final);

  // 5. Validate.
  step('validate-timeline.ts', [finalPath]);

  // 6. Render both formats.
  const hOut = p('episodes', ID, 'renders', 'smoke_h.mp4');
  const vOut = p('episodes', ID, 'renders', 'smoke_v.mp4');
  step('render.ts', [finalPath, hOut, '--preset', 'master']);
  step('render.ts', [finalPath, vOut, '--vertical', '--preset', 'social']);

  // 7. Arabic SRT.
  step('srt.ts', [finalPath, p('episodes', ID, 'subtitles', 'smoke_ar.srt')]);

  // 8. QC both.
  step('qc.ts', [finalPath, hOut]);
  step('qc.ts', [finalPath, vOut, '--vertical']);

  // 9. Summary report with real measured values.
  const loud = JSON.parse(fs.readFileSync(p('episodes', ID, 'audio', 'loudness_report.json'), 'utf8'));
  const qcH = JSON.parse(fs.readFileSync(p('episodes', ID, 'qc', 'qc_horizontal.json'), 'utf8'));
  const qcV = JSON.parse(fs.readFileSync(p('episodes', ID, 'qc', 'qc_vertical.json'), 'utf8'));
  const elapsed = ((Date.now() - started) / 1000).toFixed(1);

  const summary = [
    `# NASEEJ Smoke Test — ${ID}`,
    '',
    `Completed: ${new Date().toISOString()} in ${elapsed}s`,
    '',
    'Original synthetic placeholders only. NOT a real episode. REVIEW ONLY.',
    '',
    '## Pipeline steps executed',
    '1. import-brand.ts — brand masters imported + verified',
    '2. placeholder generation (FFmpeg lavfi, original)',
    '3. radio-edit.ts — audio-first master + stems + loudness',
    '4. validate-timeline.ts — schema + asset + frame checks',
    '5. render.ts — NaseejEpisode 1920x1080',
    '6. render.ts — NaseejVertical 1080x1920',
    '7. srt.ts — Arabic subtitles',
    '8. qc.ts — technical QC + frame extraction (both formats)',
    '',
    '## Measured results',
    `- Radio edit loudness: I=${loud.finalMeasured.integrated?.toFixed(2)} LUFS, TP=${loud.finalMeasured.truePeak?.toFixed(2)} dBTP`,
    `- QC horizontal: ${qcH.status}`,
    `- QC vertical: ${qcV.status}`,
    '',
    '## Outputs',
    `- episodes/${ID}/renders/smoke_h.mp4`,
    `- episodes/${ID}/renders/smoke_v.mp4`,
    `- episodes/${ID}/audio/radio_edit.wav`,
    `- episodes/${ID}/subtitles/smoke_ar.srt`,
    `- episodes/${ID}/qc/frames/ (visual inspection)`,
    '',
    '## Unverified (require owner/human review)',
    '- Listening QC (agent cannot audition audio)',
    '- Editorial/semantic QC (not applicable to synthetic placeholders)',
  ].join('\n');
  writeText(p('episodes', ID, 'smoke_report.md'), summary + '\n');
  console.log(`\nSmoke test complete in ${elapsed}s. Report: episodes/${ID}/smoke_report.md`);
}

main().catch((e) => {
  console.error('SMOKE FAILED:', e);
  process.exit(1);
});
