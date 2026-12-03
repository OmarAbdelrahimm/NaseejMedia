/**
 * Validate owner-provided source media in an episode inbox (master directive §7).
 * Usage: tsx scripts/ingest.ts <episode-id>
 *
 * Checks naming convention, codec, duration, audio presence and checksums; writes
 * inbox_manifest.json + ingest_report.md. Flags missing/irreparable items so the
 * agent can request only essential replacements. Never fabricates access.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { probe, videoStream, audioStream, parseFps } from './lib/ffmpeg';
import { episodeDir, ensureDir } from './lib/paths';
import { writeJson, writeText, checksToMarkdown, type Check } from './lib/report';

const NAME_RE = /^(S|B|M|SFX|VO)\d{2}_[A-Za-z0-9]+_[A-Za-z0-9]+\.(mp4|mov|mkv|wav|mp3|m4a|flac|png|jpg)$/i;

async function main() {
  const id = process.argv[2];
  if (!id) {
    console.error('Usage: tsx scripts/ingest.ts <episode-id>');
    process.exit(2);
  }
  const inbox = path.join(episodeDir(id), 'inbox');
  if (!fs.existsSync(inbox)) {
    console.error(`Inbox not found: ${inbox}. Owner must upload authorized media first.`);
    process.exit(1);
  }
  const files = fs.readdirSync(inbox).filter((f) => !f.startsWith('.'));
  const checks: Check[] = [];
  const records: Array<Record<string, unknown>> = [];

  for (const f of files) {
    const abs = path.join(inbox, f);
    const stat = fs.statSync(abs);
    if (!stat.isFile()) continue;
    const md5 = crypto.createHash('md5').update(fs.readFileSync(abs)).digest('hex');
    const namingOk = NAME_RE.test(f);
    try {
      const pr = await probe(abs);
      const v = videoStream(pr);
      const a = audioStream(pr);
      const dur = parseFloat(pr.format.duration ?? '0');
      const isVideo = !!v;
      const isAudioOnly = !v && !!a;
      const needsAudio = /^(S|VO)/i.test(f);
      const audioOk = !needsAudio || !!a;
      const status: Check['status'] = namingOk && audioOk && dur > 0 ? 'PASS' : 'PARTIAL';
      checks.push({
        name: f,
        status,
        detail: `${v ? `${v.codec_name} ${v.width}x${v.height}@${parseFps(v.avg_frame_rate).toFixed(2)}` : a?.codec_name ?? 'image'} ${dur.toFixed(2)}s${needsAudio && !a ? ' — MISSING AUDIO' : ''}${!namingOk ? ' — naming convention' : ''}`,
      });
      records.push({ file: f, md5, bytes: stat.size, durationSec: dur, video: v ?? null, audio: a ?? null, namingOk, audioOk, isVideo, isAudioOnly });
    } catch (e) {
      checks.push({ name: f, status: 'FAIL', detail: `probe failed: ${(e as Error).message.slice(0, 160)}` });
      records.push({ file: f, md5, bytes: stat.size, error: (e as Error).message });
    }
  }

  const manifest = { episodeId: id, ingestedAt: new Date().toISOString(), count: records.length, records };
  writeJson(path.join(episodeDir(id), 'inbox_manifest.json'), manifest);
  writeText(path.join(episodeDir(id), 'ingest_report.md'), checksToMarkdown(`Ingest — ${id}`, checks));
  console.log(`Ingested ${records.length} file(s) from ${inbox}`);
  for (const c of checks) console.log(`  [${c.status}] ${c.name}: ${c.detail}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
