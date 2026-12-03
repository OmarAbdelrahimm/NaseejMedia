/**
 * Probe one or more media files and print a technical summary.
 * Usage: tsx scripts/probe.ts <file...>
 */
import { probe, videoStream, audioStream, parseFps } from './lib/ffmpeg';

async function main() {
  const files = process.argv.slice(2);
  if (files.length === 0) {
    console.error('Usage: tsx scripts/probe.ts <file...>');
    process.exit(2);
  }
  for (const file of files) {
    const pr = await probe(file);
    const v = videoStream(pr);
    const a = audioStream(pr);
    console.log(`\n=== ${file} ===`);
    console.log(`format: ${pr.format.format_name}  duration: ${pr.format.duration}s  size: ${pr.format.size} bytes`);
    if (v) console.log(`video: ${v.codec_name} ${v.width}x${v.height} @ ${parseFps(v.avg_frame_rate ?? v.r_frame_rate).toFixed(3)} fps`);
    if (a) console.log(`audio: ${a.codec_name} ${a.sample_rate} Hz ${a.channels}ch (${a.channel_layout})`);
    else console.log('audio: NONE');
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
