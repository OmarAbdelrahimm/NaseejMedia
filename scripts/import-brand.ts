/**
 * Import the supplied NASEEJ brand kit immutably and verify integrity.
 * Usage: tsx scripts/import-brand.ts [--kit <dir>]
 * Default kit dir: google_drive/kit/NASEEJ_Agent_Kit
 *
 * - Copies brand masters to assets/brand/masters (read-only, never modified).
 * - Verifies each asset's dimensions against brand/manifest.json via ffprobe.
 * - Derives a small emblem bug for the IdentityMark component.
 * - Archives loose source composites under assets/brand/sources.
 * - Writes assets/brand/IMPORT_REPORT.json with checksums and PASS/FAIL.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { p, ensureDir } from './lib/paths';
import { probe, videoStream, run, FFMPEG } from './lib/ffmpeg';
import { writeJson, type Check } from './lib/report';

interface ManifestAsset {
  file: string;
  role: string;
  dimensions: [number, number];
  note?: string;
}
interface Manifest {
  display_name: string;
  handle_proposed: string;
  handle_verified: boolean;
  slogan: string;
  positioning: string;
  assets: ManifestAsset[];
  palette_proposed: Record<string, string>;
  note: string;
}

function md5(file: string): string {
  return crypto.createHash('md5').update(fs.readFileSync(file)).digest('hex');
}

async function main() {
  const kitArgIdx = process.argv.indexOf('--kit');
  const kitDir = kitArgIdx >= 0 ? process.argv[kitArgIdx + 1] : p('google_drive', 'kit', 'NASEEJ_Agent_Kit');
  const brandSrc = path.join(kitDir, 'brand');
  const kitManifestPath = path.join(brandSrc, 'manifest.json');
  const persistedManifestPath = p('assets', 'brand', 'manifest.json');
  // google_drive/ is gitignored and can be absent after a sandbox reset. Fall back to
  // verify-in-place mode: immutable masters + manifest are persisted in Git; verify
  // them against the last good import report instead of re-copying from Drive.
  const verifyOnly = !fs.existsSync(kitManifestPath);
  if (verifyOnly && !fs.existsSync(persistedManifestPath)) {
    console.error(`Manifest not found: ${kitManifestPath} (no persisted copy either). Re-download the kit via the Drive connector.`);
    process.exit(1);
  }
  const manifestPath = verifyOnly ? persistedManifestPath : kitManifestPath;
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as Manifest;
  const prevReportPath = p('assets', 'brand', 'IMPORT_REPORT.json');
  const prevRecords: Record<string, string> = {};
  if (fs.existsSync(prevReportPath)) {
    const prev = JSON.parse(fs.readFileSync(prevReportPath, 'utf8')) as { records?: Array<{ file: string; md5: string }> };
    for (const r of prev.records ?? []) prevRecords[r.file] = r.md5;
  }

  const mastersDir = p('assets', 'brand', 'masters');
  const derivedDir = p('assets', 'brand', 'derived');
  const sourcesDir = p('assets', 'brand', 'sources');
  ensureDir(mastersDir);
  ensureDir(derivedDir);
  ensureDir(sourcesDir);

  const checks: Check[] = [];
  const records: Array<{ file: string; md5: string; dimensions: [number, number]; expected: [number, number]; role: string }> = [];

  for (const asset of manifest.assets) {
    const dest = path.join(mastersDir, asset.file);
    const src = verifyOnly ? dest : path.join(brandSrc, asset.file);
    if (!fs.existsSync(src)) {
      checks.push({ name: asset.file, status: 'FAIL', detail: verifyOnly ? 'master missing — re-import from Drive required' : 'missing from kit' });
      continue;
    }
    const pr = await probe(src);
    const v = videoStream(pr);
    const dims: [number, number] = v ? [v.width ?? 0, v.height ?? 0] : [0, 0];
    const ok = dims[0] === asset.dimensions[0] && dims[1] === asset.dimensions[1];
    checks.push({
      name: asset.file,
      status: ok ? 'PASS' : 'FAIL',
      detail: `${dims[0]}x${dims[1]} (expected ${asset.dimensions[0]}x${asset.dimensions[1]}) — ${asset.role}`,
    });

    const digest = md5(src);
    if (verifyOnly) {
      const expectedMd5 = prevRecords[asset.file];
      checks.push({
        name: `md5:${asset.file}`,
        status: expectedMd5 ? (digest === expectedMd5 ? 'PASS' : 'FAIL') : 'UNVERIFIED',
        detail: expectedMd5 ? (digest === expectedMd5 ? 'matches last verified import' : 'CHANGED since last verified import') : 'no prior checksum on record',
      });
      fs.chmodSync(dest, 0o444); // restore immutability (Git does not preserve mode bits)
    } else {
      if (fs.existsSync(dest)) fs.chmodSync(dest, 0o644); // allow idempotent re-import
      fs.copyFileSync(src, dest);
      fs.chmodSync(dest, 0o444); // immutable master
    }
    records.push({ file: asset.file, md5: digest, dimensions: dims, expected: asset.dimensions, role: asset.role });
  }

  // Copy manifest verbatim (import mode only; verify mode reads the persisted copy).
  if (!verifyOnly) fs.copyFileSync(manifestPath, p('assets', 'brand', 'manifest.json'));

  // Verify the master prompt matches the archived reconstruction / verified original.
  const promptSrc = path.join(kitDir, 'MASTER_AGENT_PROMPT.md');
  const promptDest = p('NASEEJ_Agent_Kit', 'MASTER_AGENT_PROMPT.md');
  // MD5 of the byte-verified original downloaded from Drive on 2026-11-30 (Phase 0).
  const VERIFIED_PROMPT_MD5 = '0b93f1091f332e468aea4618491f02da';
  if (fs.existsSync(promptDest)) {
    if (verifyOnly) {
      const same = md5(promptDest) === VERIFIED_PROMPT_MD5;
      checks.push({ name: 'MASTER_AGENT_PROMPT.md', status: same ? 'PASS' : 'FAIL', detail: same ? 'matches verified original MD5' : 'differs from verified original' });
    } else if (fs.existsSync(promptSrc)) {
      const same = md5(promptSrc) === md5(promptDest);
      checks.push({ name: 'MASTER_AGENT_PROMPT.md', status: same ? 'PASS' : 'FAIL', detail: same ? 'byte-exact match' : 'MD5 mismatch' });
    }
  }

  // Derive emblem bug (120px) from the emblem master — the only derived export.
  const emblemSrc = path.join(mastersDir, 'emblem_master.png');
  if (fs.existsSync(emblemSrc)) {
    await run(FFMPEG, ['-y', '-i', emblemSrc, '-vf', 'scale=120:120:flags=lanczos', path.join(derivedDir, 'emblem_bug_120.png')]);
    checks.push({ name: 'derived:emblem_bug_120.png', status: 'PASS', detail: '120x120 lanczos downscale for IdentityMark' });
  }

  // Archive loose source composites (superseded drafts) for provenance.
  const looseDir = p('google_drive');
  if (fs.existsSync(looseDir)) {
    for (const f of fs.readdirSync(looseDir)) {
      if (/\.png$/i.test(f) && /^[0-9A-F-]{36}\.png$/i.test(f)) {
        fs.copyFileSync(path.join(looseDir, f), path.join(sourcesDir, f));
      }
    }
  }

  const failed = checks.some((c) => c.status === 'FAIL');
  const report = { status: failed ? 'FAIL' : 'PASS', mode: verifyOnly ? 'verify-in-place' : 'import', importedAt: new Date().toISOString(), kitDir: verifyOnly ? 'assets/brand/masters (Drive working copy absent)' : kitDir, manifest, records, checks };
  writeJson(p('assets', 'brand', 'IMPORT_REPORT.json'), report);

  // Update brand config status.
  const brandConfigPath = p('config', 'brand.json');
  const cfg = JSON.parse(fs.readFileSync(brandConfigPath, 'utf8'));
  cfg.assets.status = failed ? 'IMPORT_FAILED' : 'IMPORTED';
  cfg.assets.manifestPath = 'assets/brand/manifest.json';
  fs.writeFileSync(brandConfigPath, JSON.stringify(cfg, null, 2) + '\n');

  console.log(`Brand import ${failed ? 'FAIL' : 'PASS'}`);
  for (const c of checks) console.log(`  [${c.status}] ${c.name}: ${c.detail}`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
