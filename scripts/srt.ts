/**
 * Export Arabic SRT subtitles from a validated timeline's captions.
 * Usage: tsx scripts/srt.ts <timeline.json> <out.srt>
 */
import fs from 'node:fs';
import { parseTimeline } from '../src/lib/timeline-schema';
import { framesToSrtTime } from '../src/lib/timing';
import { writeText } from './lib/report';

function main() {
  const [file, out] = process.argv.slice(2);
  if (!file || !out) {
    console.error('Usage: tsx scripts/srt.ts <timeline.json> <out.srt>');
    process.exit(2);
  }
  const tl = parseTimeline(JSON.parse(fs.readFileSync(file, 'utf8')));
  const fps = tl.episode.fps;
  const captions = tl.clips
    .flatMap((c) => c.captions ?? [])
    .sort((a, b) => a.startFrame - b.startFrame);

  const blocks = captions.map((c, i) => {
    return `${i + 1}\n${framesToSrtTime(c.startFrame, fps)} --> ${framesToSrtTime(c.endFrame, fps)}\n${c.textAr}\n`;
  });
  writeText(out, blocks.join('\n'));
  console.log(`Wrote ${captions.length} captions → ${out}`);
}

main();
