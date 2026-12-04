/**
 * اختبار خادم الرفع المؤقت (بلا متصفح): جلسات، أجزاء، استئناف، تحقق، عدم الكتابة فوق ملف.
 * node scripts/test/upload_server.test.mjs
 */
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const CODE = 'TESTCODE';
const PORT = 4181 + Math.floor(Math.random() * 200);
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'naseej-upload-'));
const BASE = `http://127.0.0.1:${PORT}`;
const CHUNK = 4 * 1024 * 1024;

let pass = 0;
let fail = 0;
const ok = (c, label, extra = '') => {
  if (c) { pass += 1; console.log(`  ✅ ${label}`); }
  else { fail += 1; console.log(`  ❌ ${label} ${extra}`); }
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitHealth(timeoutMs = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const r = await fetch(`${BASE}/api/health`);
      if (r.ok) return await r.json();
    } catch { /* retry */ }
    await sleep(150);
  }
  throw new Error('server did not start');
}

const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const fpOf = (buf) => {
  const head = buf.subarray(0, 65536);
  const tail = buf.subarray(Math.max(0, buf.length - 65536));
  const sizeBuf = Buffer.alloc(8);
  sizeBuf.writeUInt32BE(buf.length >>> 0, 4);
  return sha(Buffer.concat([head, tail, sizeBuf]));
};

function api(p, { method = 'GET', token = CODE, body, raw } =
  {}) {
  return fetch(`${BASE}${p}`, {
    method,
    headers: {
      ...(token ? { 'x-upload-token': token } : {}),
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    body: raw ?? (body ? JSON.stringify(body) : undefined),
  });
}

async function putChunk(id, offset, buf, token = CODE) {
  return fetch(`${BASE}/api/session/${id}?offset=${offset}`, {
    method: 'PUT',
    headers: { 'x-upload-token': token, 'content-type': 'application/octet-stream' },
    body: buf,
  });
}

async function uploadAll(id, buf, { chunk = CHUNK, from = 0, stopAfter = Infinity } = {}) {
  let off = from;
  let sent = 0;
  while (off < buf.length) {
    const r = await putChunk(id, off, buf.subarray(off, Math.min(off + chunk, buf.length)));
    if (!r.ok) return { ok: false, status: r.status, off };
    const j = await r.json();
    off = j.received;
    sent += 1;
    if (sent >= stopAfter) return { ok: false, status: 0, off, paused: true };
  }
  return { ok: true, off };
}

// ---------------- run ----------------
const child = spawn('node', ['scripts/upload_server.mjs', '--port', String(PORT), '--max-mb', '64'], {
  cwd: path.resolve(import.meta.dirname, '..', '..'),
  env: { ...process.env, UPLOAD_CODE: CODE, UPLOAD_DIR: DIR },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let log = '';
child.stdout.on('data', (d) => { log += d; });
child.stderr.on('data', (d) => { log += d; });

try {
  const health = await waitHealth();
  console.log(`\n0) الخادم يعمل — ${JSON.stringify(health)}`);
  ok(health.ok === true, 'استجابة الصحة');
  ok(health.maxFileMB === 64, 'حد الحجم مطبَّق');

  console.log('\n1) رمز الوصول');
  const noToken = await fetch(`${BASE}/api/session`, { method: 'POST', body: '{}' });
  ok(noToken.status === 401, 'بلا رمز = 401', `got ${noToken.status}`);
  const badToken = await api('/api/session', { method: 'POST', body: { name: 'x', size: 10 }, token: 'WRONG' });
  ok(badToken.status === 401, 'رمز خاطئ = 401', `got ${badToken.status}`);

  console.log('\n2) رفع كامل 10 MiB في أجزاء 4 MiB');
  const data = crypto.randomBytes(10 * 1024 * 1024);
  const s1 = await (await api('/api/session', { method: 'POST', body: { name: 'A1_test.mp4', size: data.length, fp: fpOf(data), chunkSize: CHUNK } })).json();
  ok(s1.resume === false && s1.received === 0, 'جلسة جديدة');
  const up = await uploadAll(s1.id, data);
  ok(up.ok === true, 'كل الأجزاء قُبلت');
  const fin = await (await api(`/api/session/${s1.id}/finish`, { method: 'POST', body: { sha256: sha(data) } })).json();
  ok(fin.ok === true, 'الإنهاء نجح');
  ok(fin.size === data.length, 'الحجم مطابق');
  ok(fin.sha256 === sha(data), 'بصمة الخادم = بصمة المصدر');
  ok(fin.shaMatch === true, 'المطابقة مع بصمة المتصفح');
  ok(fs.existsSync(path.join(DIR, 'A1_test.mp4')), 'الملف موجود في مجلد العمل');
  ok(sha(fs.readFileSync(path.join(DIR, 'A1_test.mp4'))) === sha(data), 'بايتات الملف على القرص مطابقة');

  console.log('\n3) انقطاع + استئناف بنفس الملف');
  const d2 = crypto.randomBytes(9 * 1024 * 1024);
  const s2 = await (await api('/api/session', { method: 'POST', body: { name: 'A2_resume.mp4', size: d2.length, fp: fpOf(d2), chunkSize: CHUNK } })).json();
  const partial = await uploadAll(s2.id, d2, { stopAfter: 1 });
  ok(partial.paused === true && partial.off === CHUNK, `توقف بعد جزء واحد (${partial.off})`);
  const s2b = await (await api('/api/session', { method: 'POST', body: { name: 'A2_resume.mp4', size: d2.length, fp: fpOf(d2), chunkSize: CHUNK } })).json();
  ok(s2b.resume === true && s2b.received === CHUNK, 'الخادم يعيد نفس الجلسة والإزاحة');
  // ملف مختلف بنفس الاسم والحجم ⇒ يجب ألا يُستكمل
  const other = crypto.randomBytes(d2.length);
  const s2c = await (await api('/api/session', { method: 'POST', body: { name: 'A2_resume.mp4', size: other.length, fp: fpOf(other), chunkSize: CHUNK } })).json();
  ok(s2c.resume === false && s2c.id !== s2.id, 'بصمة مختلفة ⇒ جلسة جديدة (لا خلط)');
  const rest = await uploadAll(s2.id, d2, { from: s2b.received });
  ok(rest.ok, 'أكمل الاستئناف من الإزاحة');
  const fin2 = await (await api(`/api/session/${s2.id}/finish`, { method: 'POST', body: {} })).json();
  ok(fin2.sha256 === sha(d2), 'ملف الاستئناف سليم بعد الإكمال');

  console.log('\n4) إزاحة خاطئة');
  const s3 = await (await api('/api/session', { method: 'POST', body: { name: 'A3_off.mp4', size: 8 * 1024 * 1024, fp: 'f3', chunkSize: CHUNK } })).json();
  const badOff = await putChunk(s3.id, 4096, Buffer.alloc(1024));
  const badOffJson = await badOff.json();
  ok(badOff.status === 409 && badOffJson.received === 0, 'رفض إزاحة غير متسلسلة', JSON.stringify(badOffJson));

  console.log('\n5) إنهاء قبل الاكتمال');
  const early = await api(`/api/session/${s3.id}/finish`, { method: 'POST', body: {} });
  ok(early.status === 409, 'يرفض الإنهاء الناقص', `got ${early.status}`);

  console.log('\n6) عدم الكتابة فوق ملف موجود');
  const dup = crypto.randomBytes(1024 * 1024);
  const s4 = await (await api('/api/session', { method: 'POST', body: { name: 'A1_test.mp4', size: dup.length, fp: fpOf(dup), chunkSize: CHUNK } })).json();
  await uploadAll(s4.id, dup);
  const fin4 = await (await api(`/api/session/${s4.id}/finish`, { method: 'POST', body: {} })).json();
  ok(fin4.path !== 'A1_test.mp4', `اسم جديد: ${fin4.path}`, fin4.path);
  ok(fs.existsSync(path.join(DIR, 'A1_test.mp4')) && fs.existsSync(path.join(DIR, path.basename(fin4.path))), 'الأصلي باقٍ والجديد أُضيف');

  console.log('\n7) تجاوز الحد');
  const big = await api('/api/session', { method: 'POST', body: { name: 'huge.mkv', size: 65 * 1024 * 1024, fp: 'x' } });
  ok(big.status === 413, 'رفض ملفًا فوق الحد', `got ${big.status}`);
} finally {
  child.kill('SIGTERM');
  await sleep(400);
}

const code = fs.existsSync(path.join(DIR, '.access-code')) ? fs.readFileSync(path.join(DIR, '.access-code'), 'utf8').trim() : '?';
console.log(`\n(رمز الجلسة في السجل: ${log.match(/ACCESS CODE: (\S+)/)?.[1] ?? '—'} · ملف الرمز: ${code})`);
console.log(`\nالنتيجة: ${pass} ناجح · ${fail} فاشل`);
console.log(`مجلد الاختبار: ${DIR}`);
process.exit(fail ? 1 : 0);
