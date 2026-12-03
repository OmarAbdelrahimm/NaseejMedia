// Builds EP-001 audio-first radio base timeline from recorded v5 stems + original score.
// Reads real durations via ffprobe; 30 fps; gaps = quote-card breathing moments.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const fp = require('ffprobe-static').path;
const FPS = 30;
const S = 'episodes/EP-001/audio/stems/';
const dur = (f) => parseFloat(execFileSync(fp, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', S + f]).toString().trim());
const fr = (sec) => Math.round(sec * FPS);

const seq = [
  { id: 'N1a', file: 'N1a_v5.wav', gapBefore: 120 }, // 4s music lead-in
  { id: 'N1b', file: 'N1b_v5.wav', gapBefore: 30 },  // breath at «قفل الباب؟»
  { id: 'N2', file: 'N2_v5.wav', gapBefore: 120 },   // Q15 card
  { id: 'N3', file: 'N3_v5.wav', gapBefore: 120 },   // Q17 card
  { id: 'N4a', file: 'N4a_v5.wav', gapBefore: 120 }, // Q08 card
  { id: 'N4b', file: 'N4b_v5.wav', gapBefore: 30 },  // breath
  { id: 'N5', file: 'N5_v5_cta.wav', gapBefore: 150 } // outro card then CTA
];
const TAIL = 120;
let cursor = 0;
const assets = [];
const clips = [];
const map = [];
for (const s of seq) {
  const d = fr(dur(s.file));
  cursor += s.gapBefore;
  assets.push({ id: s.id, kind: 'audio', src: S + s.file, sourceInFrames: 0, sourceOutFrames: d, rights: 'owned', provenance: 'NASEEJ original narration v5 — voice-00 (owner-locked), text by owner' });
  clips.push({ id: 'vo-' + s.id, trackId: 'vo1', assetId: s.id, kind: 'vo', timelineInFrames: cursor, durationInFrames: d, sourceInFrames: 0, audio: { gainDb: 0, fadeInFrames: 3, fadeOutFrames: 6 } });
  map.push({ id: s.id, startFrame: cursor, endFrame: cursor + d, startSec: +(cursor / FPS).toFixed(2), durSec: +(d / FPS).toFixed(2) });
  cursor += d;
}
const total = cursor + TAIL;
assets.push({ id: 'M01', kind: 'audio', src: S + 'M01_Certainty_Score.wav', sourceInFrames: 0, sourceOutFrames: total, rights: 'owned', provenance: 'Original procedural score — scripts/compose_score_ep001.py (seed 7)' });
clips.push({ id: 'mus-M01', trackId: 'm1', assetId: 'M01', kind: 'music', timelineInFrames: 0, durationInFrames: total, sourceInFrames: 0, audio: { gainDb: -18, fadeInFrames: 60, fadeOutFrames: 150 } });

const m2start = map.find(m => m.id === 'N2').startFrame;
const m3start = map.find(m => m.id === 'N4a').startFrame;
const tl = {
  episode: {
    id: 'EP-001', titleAr: 'ثمن اليقين', titleEn: 'The Price of Certainty',
    fps: FPS, width: 1920, height: 1080, durationInFrames: total, form: 'debate',
    thesisAr: 'اليقين المطلق هشاشة لا قوة؛ النضج يقين مؤقت مبني على دليل وباب مفتوح للمراجعة',
    reviewOnly: true
  },
  assets,
  speakers: [{ id: 'narrator', nameAr: 'راوي نسيج', role: 'original narration (voice-00)' }],
  tracks: [
    { id: 'vo1', kind: 'audio', role: 'vo' },
    { id: 'm1', kind: 'audio', role: 'music' }
  ],
  clips,
  musicCues: [
    { id: 'mc1', assetId: 'M01', startFrame: 0, endFrame: m2start, intentAr: 'فضول وحكي دافئ — باد حجاز على ري صغير ونقرات متفرقة', gainDb: -18 },
    { id: 'mc2', assetId: 'M01', startFrame: m2start, endFrame: m3start, intentAr: 'توتر القفل — درون منخفض ونبض 72 وتنافر متصاعد ثم انحصار', gainDb: -18 },
    { id: 'mc3', assetId: 'M01', startFrame: m3start, endFrame: total, intentAr: 'طمأنينة وحل دافئ — فا كبير ثم بي مول ثم ري الكبير الختامي وخفوت', gainDb: -18 }
  ],
  semanticLinks: []
};
fs.mkdirSync('episodes/EP-001/timeline', { recursive: true });
fs.writeFileSync('episodes/EP-001/timeline/ep001_radio_base.json', JSON.stringify(tl, null, 2) + '\n');
console.log('TIMELINE OK total', total, 'frames =', (total / FPS).toFixed(2) + 's');
console.table(map);
