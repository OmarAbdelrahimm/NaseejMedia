#!/usr/bin/env node
/**
 * خادم رفع مؤقت داخل بيئة العمل: رفع مجزّأ قابل للاستكمال، برمز وصول، وحدود حجم.
 *
 *   node scripts/upload_server.mjs [--port 4180] [--max-mb 4096] [--chunk-mb 4]
 *
 * - كل الملفات تبقى داخل `uploads/` (مستثنى من Git) ولا تُرسل لأي خدمة خارجية.
 * - الجلسات محفوظة في `uploads/.sessions.json` ⇒ الاستئناف يعمل حتى بعد إعادة تشغيل الخادم.
 * - رمز الوصول يُطبع عند التشغيل ويُكتب في `uploads/.access-code` (للاستخدام المحلي فقط).
 */
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PAGE_DIR = path.join(ROOT, 'tools', 'upload_server');

const argv = process.argv.slice(2);
const arg = (name, dflt) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : dflt;
};
const PORT = Number(arg('port', process.env.PORT || 4180));
const MAX_MB = Number(arg('max-mb', process.env.MAX_MB || 4096));
const CHUNK_MB = Number(arg('chunk-mb', process.env.CHUNK_MB || 4));
const CHUNK = Math.round(CHUNK_MB * 1024 * 1024);
const MAX_BYTES = MAX_MB * 1024 * 1024;
const MAX_SESSIONS = 40;

const UPLOAD_DIR = process.env.UPLOAD_DIR ? path.resolve(process.env.UPLOAD_DIR) : path.join(ROOT, 'uploads');
const INCOMING = path.join(UPLOAD_DIR, '.incoming');
const STATE_FILE = path.join(UPLOAD_DIR, '.sessions.json');
fs.mkdirSync(INCOMING, { recursive: true });

// ---------- access code ----------
const CODE_FILE = path.join(UPLOAD_DIR, '.access-code');
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
let ACCESS_CODE = process.env.UPLOAD_CODE || '';
if (!ACCESS_CODE) {
  const bytes = crypto.randomBytes(8);
  ACCESS_CODE = [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('');
}
fs.writeFileSync(CODE_FILE, ACCESS_CODE + '\n', { mode: 0o600 });

function tokenOk(req, url) {
  const given = String(req.headers['x-upload-token'] || url.searchParams.get('t') || '');
  const a = Buffer.from(given.padEnd(32, ' '));
  const b = Buffer.from(ACCESS_CODE.padEnd(32, ' '));
  return given.length > 0 && crypto.timingSafeEqual(a, b);
}

// ---------- sessions ----------
/** @type {Map<string, any>} */
const sessions = new Map();
let saveTimer = null;

function loadState() {
  try {
    const raw = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    for (const s of raw.sessions || []) sessions.set(s.id, s);
  } catch {
    /* أول تشغيل */
  }
}
function saveStateSoon() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    const data = JSON.stringify({ sessions: [...sessions.values()] }, null, 0);
    fs.writeFile(STATE_FILE, data, () => {});
  }, 120);
}

const safeName = (name) =>
  path.basename(String(name || 'file')).replace(/[\u0000-\u001f/\\:*?"<>|]/g, '_').slice(0, 180) || 'file';

async function uniquePath(dir, name) {
  const ext = path.extname(name);
  const base = name.slice(0, name.length - ext.length);
  let candidate = path.join(dir, name);
  let i = 2;
  while (fs.existsSync(candidate)) {
    candidate = path.join(dir, `${base} (${i})${ext}`);
    i += 1;
  }
  return candidate;
}

function json(res, code, obj, headOnly = false) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(headOnly ? undefined : body);
}

async function readBody(req, limitBytes) {
  const chunks = [];
  let total = 0;
  for await (const c of req) {
    total += c.length;
    if (total > limitBytes) {
      const err = new Error('body too large');
      err.code = 'TOO_LARGE';
      throw err;
    }
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}

async function readJson(req, limit = 64 * 1024) {
  const buf = await readBody(req, limit);
  if (!buf.length) return {};
  return JSON.parse(buf.toString('utf8'));
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8' };

function servePage(res, file, headOnly = false) {
  fs.readFile(file, (err, buf) => {
    if (err) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('not found');
      return;
    }
    res.writeHead(200, {
      'content-type': MIME[path.extname(file)] || 'application/octet-stream',
      'cache-control': 'no-store',
      'x-frame-options': 'ALLOWALL',
      'content-security-policy': 'frame-ancestors *',
    });
    res.end(headOnly ? undefined : buf);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;
  const headOnly = req.method === 'HEAD';
  const isGet = req.method === 'GET' || headOnly;

  try {
    // صفحة + صحة (بلا رمز)
    if (isGet && (p === '/' || p === '/index.html')) return servePage(res, path.join(PAGE_DIR, 'index.html'), headOnly);
    if (isGet && p === '/app.js') return servePage(res, path.join(PAGE_DIR, 'app.js'), headOnly);
    if (isGet && p === '/api/health') {
      let freeGB = -1;
      try { const st = fs.statfsSync(ROOT); freeGB = Math.round((st.bavail * st.bsize) / 1e9); } catch { /* ignore */ }
      return json(res, 200, { ok: true, maxFileMB: MAX_MB, chunkMB: CHUNK_MB, chunkBytes: CHUNK, freeGB, sessions: sessions.size }, headOnly);
    }

    if (!p.startsWith('/api/')) return json(res, 404, { error: 'not_found' });
    if (!tokenOk(req, url)) return json(res, 401, { error: 'bad_code', message: 'رمز الوصول غير صحيح' });

    // إنشاء جلسة / استئناف
    if (req.method === 'POST' && p === '/api/session') {
      const body = await readJson(req);
      const name = safeName(body.name);
      const size = Number(body.size);
      const fp = String(body.fp || '');
      const chunkSize = Math.min(Math.max(Number(body.chunkSize) || CHUNK, 256 * 1024), 32 * 1024 * 1024);

      if (!Number.isFinite(size) || size <= 0) return json(res, 400, { error: 'bad_size' });
      if (size > MAX_BYTES) return json(res, 413, { error: 'too_large', maxFileMB: MAX_MB });

      // استئناف: نفس البصمة الجزئية ونفس الحجم
      for (const s of sessions.values()) {
        if (s.fp && s.fp === fp && s.size === size && ['uploading', 'paused'].includes(s.status)) {
          const exists = fs.existsSync(s.tempPath);
          if (exists) {
            const onDisk = fs.statSync(s.tempPath).size;
            s.received = onDisk; // الحقيقة على القرص
            return json(res, 200, {
              id: s.id, resume: true, received: s.received, size: s.size, chunkBytes: s.chunkSize, name: s.name,
            });
          }
          s.status = 'broken';
        }
      }

      if (sessions.size >= MAX_SESSIONS) return json(res, 429, { error: 'too_many_sessions' });
      const id = crypto.randomBytes(12).toString('hex');
      const tempPath = path.join(INCOMING, `${id}.part`);
      await fsp.writeFile(tempPath, Buffer.alloc(0));
      const s = {
        id, name, size, received: 0, fp, chunkSize, tempPath,
        status: 'uploading', createdAt: new Date().toISOString(), declaredSha256: null,
      };
      sessions.set(id, s);
      saveStateSoon();
      return json(res, 200, { id, resume: false, received: 0, size, chunkBytes: chunkSize, name });
    }

    // حالة جلسة
    if (isGet && p.startsWith('/api/session/')) {
      const id = p.split('/')[3];
      const s = sessions.get(id);
      if (!s) return json(res, 404, { error: 'not_found' });
      if (fs.existsSync(s.tempPath)) s.received = fs.statSync(s.tempPath).size;
      return json(res, 200, { id: s.id, name: s.name, size: s.size, received: s.received, status: s.status, chunkBytes: s.chunkSize });
    }

    // استلام جزء
    if (req.method === 'PUT' && /^\/api\/session\/[^/]+$/.test(p)) {
      const s = sessions.get(p.split('/')[3]);
      if (!s) return json(res, 404, { error: 'not_found' });
      if (s.status === 'done') return json(res, 409, { error: 'already_done' });
      const offset = Number(url.searchParams.get('offset'));
      const onDisk = fs.existsSync(s.tempPath) ? fs.statSync(s.tempPath).size : 0;
      if (offset !== onDisk) {
        return json(res, 409, { error: 'offset_mismatch', received: onDisk });
      }
      const buf = await readBody(req, Math.min(s.chunkSize * 2, 64 * 1024 * 1024));
      if (onDisk + buf.length > s.size) return json(res, 413, { error: 'beyond_size' });
      const fh = await fsp.open(s.tempPath, 'r+');
      try {
        await fh.write(buf, 0, buf.length, onDisk);
      } finally {
        await fh.close();
      }
      s.received = onDisk + buf.length;
      s.status = 'uploading';
      saveStateSoon();
      return json(res, 200, { received: s.received, size: s.size });
    }

    // إنهاء + تحقق
    if (req.method === 'POST' && /^\/api\/session\/[^/]+\/finish$/.test(p)) {
      const s = sessions.get(p.split('/')[3]);
      if (!s) return json(res, 404, { error: 'not_found' });
      const body = await readJson(req);
      const onDisk = fs.existsSync(s.tempPath) ? fs.statSync(s.tempPath).size : 0;
      if (onDisk !== s.size) return json(res, 409, { error: 'incomplete', received: onDisk, expected: s.size });

      const sha256 = await new Promise((resolve, reject) => {
        const h = crypto.createHash('sha256');
        fs.createReadStream(s.tempPath)
          .on('data', (d) => h.update(d))
          .on('end', () => resolve(h.digest('hex')))
          .on('error', reject);
      });
      const finalPath = await uniquePath(UPLOAD_DIR, s.name);
      await fsp.rename(s.tempPath, finalPath);
      s.status = 'done';
      s.received = s.size;
      const rel = path.relative(ROOT, finalPath);
      s.finalPath = rel.startsWith('..') ? finalPath : rel;
      s.sha256 = sha256;
      s.finishedAt = new Date().toISOString();
      s.clientSha256 = body.sha256 || null;
      s.shaMatch = body.sha256 ? body.sha256 === sha256 : null;
      saveStateSoon();
      return json(res, 200, {
        ok: true,
        path: s.finalPath,
        size: s.size,
        sha256,
        clientSha256: s.clientSha256,
        shaMatch: s.shaMatch,
      });
    }

    // إلغاء
    if (req.method === 'POST' && /^\/api\/session\/[^/]+\/abort$/.test(p)) {
      const s = sessions.get(p.split('/')[3]);
      if (!s) return json(res, 404, { error: 'not_found' });
      s.status = 'aborted';
      if (fs.existsSync(s.tempPath)) await fsp.unlink(s.tempPath).catch(() => {});
      saveStateSoon();
      return json(res, 200, { ok: true });
    }

    return json(res, 404, { error: 'not_found' });
  } catch (e) {
    if (e?.code === 'TOO_LARGE') return json(res, 413, { error: 'body_too_large' });
    return json(res, 500, { error: 'server_error', message: String(e?.message || e) });
  }
});

loadState();
server.listen(PORT, '0.0.0.0', () => {
  const freeGB = fs.statfsSync ? Math.round((fs.statfsSync(ROOT).bavail * fs.statfsSync(ROOT).bsize) / 1e9) : -1;
  console.log(`[upload] listening on 0.0.0.0:${PORT}  dir=${path.relative(ROOT, UPLOAD_DIR)}  free=${freeGB}GB`);
  console.log(`[upload] ACCESS CODE: ${ACCESS_CODE}`);
  console.log(`[upload] max file ${MAX_MB} MB · chunk ${CHUNK_MB} MiB · sessions ${sessions.size}`);
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    console.log('[upload] shutting down…');
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1500);
  });
}
