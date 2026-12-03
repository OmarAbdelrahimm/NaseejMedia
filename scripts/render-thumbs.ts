/**
 * Render EP-001 thumbnail candidates as stills (1280×720).
 * Usage: tsx scripts/render-thumbs.ts <outDir>
 */
import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { getChromium } from './lib/chromium';
import { p, ensureDir } from './lib/paths';

const VARIANTS = [
  { variant: 'paper' as const, headline: 'كسر اليقين', kicker: 'الحلقة الأولى', file: 'thumb_H1_paper.png' },
  { variant: 'door' as const, headline: 'قفل الباب؟', kicker: 'الحلقة الأولى', file: 'thumb_H2_door.png' },
  { variant: 'crowd' as const, headline: 'مفيش غير كده', kicker: 'الحلقة الأولى', file: 'thumb_H3_crowd.png' },
];

async function main() {
  const outDir = process.argv[2] ?? 'episodes/EP-001/thumbnails';
  ensureDir(outDir);
  const pub = p('public');
  ensureDir(pub);
  const emblemSrc = p('assets', 'brand', 'derived', 'emblem_alpha.png');
  const emblemDest = path.join(pub, 'assets', 'brand', 'derived', 'emblem_alpha.png');
  if (fs.existsSync(emblemSrc)) {
    ensureDir(path.dirname(emblemDest));
    try {
      if (fs.existsSync(emblemDest)) fs.unlinkSync(emblemDest);
      fs.linkSync(emblemSrc, emblemDest);
    } catch {
      fs.copyFileSync(emblemSrc, emblemDest);
    }
  }

  const browserExecutable = await getChromium();
  const serveUrl = await bundle({ entryPoint: p('src', 'index.ts'), publicDir: pub });

  for (const v of VARIANTS) {
    const inputProps = { variant: v.variant, headline: v.headline, kicker: v.kicker };
    const composition = await selectComposition({
      serveUrl,
      id: 'NaseejThumb',
      inputProps,
      browserExecutable,
    });
    const output = path.join(outDir, v.file);
    await renderStill({ composition, serveUrl, output, inputProps, browserExecutable, imageFormat: 'png' });
    console.log(`rendered ${output}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
