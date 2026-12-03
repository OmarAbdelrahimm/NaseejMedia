import fs from 'node:fs';
import path from 'node:path';
import { ensureDir } from './paths';

export type CheckStatus = 'PASS' | 'FAIL' | 'PARTIAL' | 'UNVERIFIED';

export interface Check {
  name: string;
  status: CheckStatus;
  detail: string;
}

export function writeJson(file: string, data: unknown): void {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

export function writeText(file: string, text: string): void {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, text, 'utf8');
}

export function checksToMarkdown(title: string, checks: Check[], extra?: string): string {
  const counts = checks.reduce<Record<string, number>>((acc, c) => {
    acc[c.status] = (acc[c.status] ?? 0) + 1;
    return acc;
  }, {});
  const lines = [
    `# ${title}`,
    '',
    `Generated: ${new Date().toISOString()}`,
    '',
    `Summary: ${Object.entries(counts).map(([k, v]) => `${k}=${v}`).join(', ') || 'no checks'}`,
    '',
    '| Check | Status | Detail |',
    '| --- | --- | --- |',
    ...checks.map((c) => `| ${c.name} | ${c.status} | ${c.detail.replace(/\|/g, '\\|').replace(/\n/g, ' ')} |`),
  ];
  if (extra) lines.push('', extra);
  return lines.join('\n') + '\n';
}

export function overallStatus(checks: Check[]): CheckStatus {
  if (checks.some((c) => c.status === 'FAIL')) return 'FAIL';
  if (checks.some((c) => c.status === 'PARTIAL')) return 'PARTIAL';
  if (checks.some((c) => c.status === 'UNVERIFIED')) return 'UNVERIFIED';
  return 'PASS';
}
