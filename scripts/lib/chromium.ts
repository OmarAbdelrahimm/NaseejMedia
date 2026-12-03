import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import chromium from '@sparticuz/chromium';
import { p } from './paths';

const LIB_DIR = '/tmp/naseej-chromium-libs';

/**
 * Prepare the bundled headless Chromium for rendering in this minimal container.
 * @sparticuz/chromium ships the NSS/NSPR libraries in bin/al2023.tar.br but only
 * extracts them automatically on AWS Lambda. We extract them manually and set
 * LD_LIBRARY_PATH so the browser launches without any system package install or
 * network download. SwiftShader (software GL) is extracted by executablePath().
 */
export async function getChromium(): Promise<string> {
  const exe = await chromium.executablePath();

  const libDir = path.join(LIB_DIR, 'lib');
  if (!fs.existsSync(path.join(libDir, 'libnss3.so'))) {
    const br = p('node_modules', '@sparticuz', 'chromium', 'bin', 'al2023.tar.br');
    const tar = zlib.brotliDecompressSync(fs.readFileSync(br));
    fs.mkdirSync(LIB_DIR, { recursive: true });
    const tarPath = path.join(LIB_DIR, 'al2023.tar');
    fs.writeFileSync(tarPath, tar);
    execFileSync('tar', ['-xf', tarPath, '-C', LIB_DIR]);
    fs.unlinkSync(tarPath);
  }

  process.env.LD_LIBRARY_PATH = [libDir, '/tmp', process.env.LD_LIBRARY_PATH]
    .filter(Boolean)
    .join(':');

  return exe;
}
