/**
 * Validate an episode timeline against the schema + asset existence + frame rules.
 * Usage: tsx scripts/validate-timeline.ts <timeline.json> [--skip-asset-existence]
 */
import fs from 'node:fs';
import { safeParseTimeline } from '../src/lib/timeline-schema';
import { resolveAssetSrc, p } from './lib/paths';
import { writeJson, type Check } from './lib/report';

async function main() {
  const file = process.argv[2];
  const skipExistence = process.argv.includes('--skip-asset-existence');
  if (!file) {
    console.error('Usage: tsx scripts/validate-timeline.ts <timeline.json> [--skip-asset-existence]');
    process.exit(2);
  }
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  const result = safeParseTimeline(raw);
  const checks: Check[] = [];

  if (!result.success) {
    console.error('SCHEMA FAIL:');
    for (const issue of result.error.issues) {
      console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
    }
    writeJson(file.replace(/\.json$/, '') + '.validation.json', { status: 'FAIL', issues: result.error.issues });
    process.exit(1);
  }

  const tl = result.data;
  checks.push({ name: 'schema', status: 'PASS', detail: `${tl.clips.length} clips, ${tl.assets.length} assets, ${tl.episode.durationInFrames} frames @ ${tl.episode.fps}fps` });

  let missing = 0;
  if (!skipExistence) {
    for (const asset of tl.assets) {
      const abs = resolveAssetSrc(asset.src);
      if (!fs.existsSync(abs)) {
        missing++;
        checks.push({ name: `asset:${asset.id}`, status: 'FAIL', detail: `missing file ${asset.src}` });
      }
    }
    if (missing === 0) checks.push({ name: 'asset-existence', status: 'PASS', detail: 'all asset files present' });
  } else {
    checks.push({ name: 'asset-existence', status: 'UNVERIFIED', detail: 'skipped by flag' });
  }

  const rightsBlocked = tl.assets.filter((a) => a.rights === 'rejected' || a.rights === 'pending');
  if (rightsBlocked.length > 0) {
    checks.push({ name: 'rights', status: 'PARTIAL', detail: `${rightsBlocked.length} asset(s) pending/rejected → output must be REVIEW ONLY` });
  } else {
    checks.push({ name: 'rights', status: 'PASS', detail: 'no pending/rejected assets' });
  }

  const failed = checks.some((c) => c.status === 'FAIL');
  writeJson(file.replace(/\.json$/, '') + '.validation.json', { status: failed ? 'FAIL' : 'PASS', checks });
  console.log(`Validation ${failed ? 'FAIL' : 'PASS'}: ${file}`);
  for (const c of checks) console.log(`  [${c.status}] ${c.name}: ${c.detail}`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
