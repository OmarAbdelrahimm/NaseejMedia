import { Config } from '@remotion/cli/config';

// Rendering is driven by scripts/render.ts (Node API) for full control over the
// bundled Chromium + concurrency. These defaults apply to `remotion studio`/CLI.
Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);
Config.setConcurrency(2);
Config.setCodec('h264');
