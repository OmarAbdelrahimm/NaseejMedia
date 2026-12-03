/**
 * Render an episode timeline with Remotion + bundled headless Chromium.
 * Usage: tsx scripts/render.ts <timeline.json> <out.mp4> [--vertical] [--preset master|social|proxy] [--concurrency N]
 *
 * The composition plays the approved radio-edit master audio; source visuals are
 * muted and frame-aligned. Media is served from public/ via symlinks to episodes/
 * and assets/ so raw media stays out of Git.
 */
import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { parseTimeline } from '../src/lib/timeline-schema';
import { getChromium } from './lib/chromium';
import { p, ensureDir, resolveAssetSrc } from './lib/paths';
import { writeJson } from './lib/report';
import type { Timeline } from '../src/lib/timeline-schema';

/**
 * Stage media into public/ as real files (hardlinks, copy fallback). Remotion copies
 * publicDir into a temp bundle and does NOT follow symlinks, so symlinks 404.
 * Hardlinks avoid duplicating bytes on disk while giving the bundler real files.
 */
function stagePublic(tl: Timeline): void {
  const pub = p('public');
  ensureDir(pub);
  for (const name of ['episodes', 'assets']) {
    const lp = path.join(pub, name);
    try {
      if (fs.lstatSync(lp).isSymbolicLink()) fs.unlinkSync(lp);
    } catch {
      // not present
    }
  }
  const srcs = new Set<string>([
    ...tl.assets.map((a) => a.src),
    'assets/brand/derived/emblem_bug_120.png',
  ]);
  for (const src of srcs) {
    const abs = resolveAssetSrc(src);
    if (!fs.existsSync(abs)) continue;
    const dest = path.join(pub, src);
    ensureDir(path.dirname(dest));
    try {
      if (fs.existsSync(dest)) fs.unlinkSync(dest);
      fs.linkSync(abs, dest);
    } catch {
      fs.copyFileSync(abs, dest);
    }
  }
}

async function main() {
  const args = process.argv.slice(2);
  const file = args[0];
  const out = args[1];
  if (!file || !out) {
    console.error('Usage: tsx scripts/render.ts <timeline.json> <out.mp4> [--vertical] [--preset name] [--concurrency N]');
    process.exit(2);
  }
  const vertical = args.includes('--vertical');
  const presetIdx = args.indexOf('--preset');
  const presetName = presetIdx >= 0 ? args[presetIdx + 1] : vertical ? 'social' : 'master';
  const concIdx = args.indexOf('--concurrency');
  const presets = JSON.parse(fs.readFileSync(p('config', 'render-presets.json'), 'utf8'));
  const preset = presets[presetName] ?? presets.master;
  const concurrency = concIdx >= 0 ? parseInt(args[concIdx + 1], 10) : preset.concurrency ?? 2;

  const tl = parseTimeline(JSON.parse(fs.readFileSync(file, 'utf8')));

  // Stage episode + brand media into public/ as real files for the bundler.
  stagePublic(tl);

  const browserExecutable = await getChromium();
  const chromiumOptions = { gl: 'angle-egl' as const, enableMultiProcessOnLinux: true };

  console.log(`Bundling Remotion project…`);
  const serveUrl = await bundle({
    entryPoint: p('src', 'index.ts'),
    publicDir: p('public'),
    webpackOverride: (config) => config,
  });

  const compositionId = vertical ? 'NaseejVertical' : 'NaseejEpisode';
  const composition = await selectComposition({
    serveUrl,
    id: compositionId,
    inputProps: tl,
    browserExecutable,
    chromiumOptions,
  });

  ensureDir(path.dirname(path.resolve(out)));
  console.log(`Rendering ${compositionId} ${composition.width}x${composition.height} ${composition.durationInFrames}f @ ${composition.fps}fps → ${out}`);

  const start = Date.now();
  let lastLog = -1;
  await renderMedia({
    composition,
    serveUrl,
    codec: 'h264',
    outputLocation: out,
    inputProps: tl,
    browserExecutable,
    chromiumOptions,
    concurrency,
    crf: preset.crf ?? 18,
    x264Preset: preset.x264Preset ?? 'veryfast',
    audioBitrate: preset.audioBitrate ?? '192k',
    imageFormat: 'jpeg',
    jpegQuality: preset.jpegQuality ?? 90,
    onProgress: ({ progress }) => {
      const pct = Math.round(progress * 100);
      if (pct >= lastLog + 25) {
        lastLog = pct;
        console.log(`  render ${pct}%`);
      }
    },
  });
  const elapsed = ((Date.now() - start) / 1000).toFixed(1);

  writeJson(out.replace(/\.mp4$/, '') + '.render.json', {
    compositionId,
    output: out,
    width: composition.width,
    height: composition.height,
    fps: composition.fps,
    durationInFrames: composition.durationInFrames,
    codec: 'h264',
    crf: preset.crf,
    x264Preset: preset.x264Preset,
    concurrency,
    elapsedSec: parseFloat(elapsed),
    renderedAt: new Date().toISOString(),
  });
  console.log(`Done in ${elapsed}s → ${out}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
