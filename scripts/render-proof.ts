/**
 * Render the Editorial Language v1 style proof (silent picture).
 * Usage: tsx scripts/render-proof.ts <out.mp4> [--crf 17]
 *
 * Audio is deliberately NOT rendered here: the mix (score ducked under narration +
 * procedural SFX + film grain/vignette) is built downstream with ffmpeg in
 * scripts/mix_proof.py, keeping Remotion renders cheap and repeatable.
 */
import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { getChromium } from './lib/chromium';
import { p, ensureDir } from './lib/paths';

async function main() {
  const out = process.argv[2];
  if (!out) {
    console.error('Usage: tsx scripts/render-proof.ts <out.mp4> [--crf N]');
    process.exit(2);
  }
  const crfArg = process.argv.indexOf('--crf');
  const crf = crfArg >= 0 ? parseInt(process.argv[crfArg + 1], 10) : 17;

  const pub = p('public');
  ensureDir(pub);

  // Stage the owner-supplied emblem as a real file (Remotion does not follow symlinks).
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
  } else {
    console.warn('emblem_alpha.png missing — end card will render without the mark');
  }

  const browserExecutable = await getChromium();
  const chromiumOptions = { gl: 'angle-egl' as const, enableMultiProcessOnLinux: true };

  console.log('Bundling Remotion project…');
  const serveUrl = await bundle({
    entryPoint: p('src', 'index.ts'),
    publicDir: pub,
    webpackOverride: (config) => config,
  });

  const composition = await selectComposition({
    serveUrl,
    id: 'NaseejProof',
    browserExecutable,
    chromiumOptions,
  });

  ensureDir(path.dirname(path.resolve(out)));
  console.log(
    `Rendering NaseejProof ${composition.width}x${composition.height} ${composition.durationInFrames}f @ ${composition.fps}fps → ${out}`,
  );

  const start = Date.now();
  let last = -1;
  await renderMedia({
    composition,
    serveUrl,
    codec: 'h264',
    outputLocation: out,
    browserExecutable,
    chromiumOptions,
    concurrency: 2,
    crf,
    x264Preset: 'veryfast',
    imageFormat: 'jpeg',
    jpegQuality: 94,
    onProgress: ({ progress }) => {
      const pct = Math.round(progress * 100);
      if (pct >= last + 20) {
        last = pct;
        console.log(`  render ${pct}%`);
      }
    },
  });

  const elapsed = ((Date.now() - start) / 1000).toFixed(1);
  const meta = {
    compositionId: 'NaseejProof',
    output: out,
    width: composition.width,
    height: composition.height,
    fps: composition.fps,
    durationInFrames: composition.durationInFrames,
    crf,
    silent: true,
    elapsedSec: parseFloat(elapsed),
    renderedAt: new Date().toISOString(),
  };
  fs.writeFileSync(out.replace(/\.mp4$/, '') + '.render.json', JSON.stringify(meta, null, 1));
  console.log(`Done in ${elapsed}s → ${out}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
