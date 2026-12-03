import path from 'node:path';
import fs from 'node:fs';

export const repoRoot = path.resolve(process.env.NASEEJ_ROOT ?? process.cwd());

export function p(...segments: string[]): string {
  return path.join(repoRoot, ...segments);
}

export function episodeDir(id: string): string {
  return p('episodes', id);
}

export function ensureDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
}

export function exists(rel: string): boolean {
  return fs.existsSync(p(rel));
}

/** Resolve a timeline asset src (repo-relative) to an absolute path. */
export function resolveAssetSrc(src: string): string {
  return path.isAbsolute(src) ? src : p(src);
}
