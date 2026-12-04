/**
 * منطق الرفع المجزّأ (Drive resumable protocol) — مشترك بين الصفحة والاختبارات.
 * بروتوكول Google: PUT على session URI مع X-Goog-Upload-Offset و X-Goog-Upload-Command.
 *   - 308 = لم يكتمل (تابع)
 *   - 200/201 = اكتمل (finalize)
 *   - command "query" = اسأل عن الإزاحة المؤكدة
 */

export const MIN_CHUNK = 256 * 1024; // 256 KiB — أصغر مسموح في بروتوكول Drive
export const DEFAULT_CHUNK = 8 * 1024 * 1024;
export const MAX_FILE_MB = 90; // حدّ الاستلام عندنا (connector ≤100 MB)

export function clampChunk(size) {
  const s = Math.max(MIN_CHUNK, Math.floor(size / MIN_CHUNK) * MIN_CHUNK);
  return s;
}

export function formatBytes(n) {
  if (!Number.isFinite(n)) return '—';
  const u = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < u.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${v.toFixed(v >= 10 || i === 0 ? 0 : 1)} ${u[i]}`;
}

export function formatDuration(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '—';
  const s = Math.round(sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m >= 60) return `${Math.floor(m / 60)}س ${m % 60}د`;
  return m ? `${m}د ${String(r).padStart(2, '0')}ث` : `${r}ث`;
}

/** أسماء الملفات المسموحة: A<رقم>_<اسم>.<امتداد> */
export const NAME_RE = /^A\d{1,2}_[A-Za-z0-9\-_.]+\.(mp4|mov|mkv|webm|m4a|mp3|wav|pdf|docx|txt)$/;

export function validateName(name) {
  if (NAME_RE.test(name)) return { ok: true, level: 'ok', msg: 'الاسم مطابق للقانون' };
  return {
    ok: false,
    level: 'warn',
    msg: 'الاسم لا يطابق القانون A<رقم>_<اسم>.<امتداد> — سيُقبل لكن يجب إعادة تسميته بعد الرفع',
  };
}

/** بصمة SHA-256 (WebCrypto في المتصفح، globalThis.crypto.subtle في Node 22). */
export async function sha256Hex(blob) {
  const buf = await blob.arrayBuffer();
  const digest = await globalThis.crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** استخراج معرّف الملف ورابطه من رد finalize (إن وُجد). */
export function parseFinalJson(text) {
  try {
    const j = JSON.parse(text);
    return { id: j.id ?? null, name: j.name ?? null, size: j.size ?? null, link: j.webViewLink ?? null };
  } catch {
    return { id: null, name: null, size: null, link: null };
  }
}

export async function querySessionOffset(sessionUrl, fetchImpl = globalThis.fetch, signal) {
  const res = await fetchImpl(sessionUrl, {
    method: 'PUT',
    headers: {
      'X-Goog-Upload-Command': 'query',
      'Content-Length': '0',
    },
    body: null,
    signal,
  });
  const range = res.headers.get('range') || res.headers.get('Range');
  if (range) {
    const m = /bytes=\d+-(\d+)/.exec(range);
    if (m) return Number(m[1]) + 1;
  }
  return null;
}

/**
 * يرفع blob واحدًا بالكامل مع استئناف تلقائي.
 * sink: كائن اختياري { onChunk({offset, end, total, status}), onRetry({attempt, error}) }
 */
export async function uploadBlob({
  blob,
  sessionUrl,
  chunkSize = DEFAULT_CHUNK,
  fetchImpl = globalThis.fetch,
  signal,
  retries = 5,
  retryBaseMs = 900,
  onProgress,
  onChunk,
  onRetry,
  startOffset = 0,
}) {
  const total = blob.size;
  const chunk = clampChunk(chunkSize);
  let offset = Math.min(Math.max(0, startOffset), total);
  const started = Date.now();
  let lastTick = started;
  let lastBytes = 0;
  let speed = 0;

  const emit = (extra = {}) => {
    const now = Date.now();
    const dt = (now - lastTick) / 1000;
    if (dt > 0.25) {
      const inst = (offset - lastBytes) / dt;
      speed = speed ? speed * 0.7 + inst * 0.3 : inst;
      lastTick = now;
      lastBytes = offset;
    }
    const elapsed = (now - started) / 1000;
    onProgress?.({
      offset,
      total,
      ratio: total ? offset / total : 1,
      speed,
      eta: speed > 1024 ? (total - offset) / speed : Infinity,
      elapsed,
      ...extra,
    });
  };

  emit();

  while (offset < total) {
    const end = Math.min(offset + chunk, total);
    const isLast = end === total;
    const part = blob.slice(offset, end);
    let attempt = 0;

    for (;;) {
      const headers = {
        'X-Goog-Upload-Offset': String(offset),
        'X-Goog-Upload-Command': isLast ? 'upload, finalize' : 'upload',
      };
      try {
        const res = await fetchImpl(sessionUrl, { method: 'PUT', headers, body: part, signal });
        const status = res.status;

        if (status === 308) {
          offset = end;
          emit();
          onChunk?.({ offset, end, total, status: 'active' });
          break;
        }
        if (res.ok) {
          const text = await res.text();
          const info = parseFinalJson(text);
          offset = total;
          emit({ done: true });
          onChunk?.({ offset, end, total, status: 'final' });
          return { ok: true, bytes: total, file: info, finalStatus: status };
        }
        if (status === 404 || status === 410) {
          const err = new Error('انتهت صلاحية جلسة الرفع (404/410) — اطلب جلسة جديدة');
          err.code = 'SESSION_EXPIRED';
          throw err;
        }
        if (status === 403) {
          const err = new Error('الجلسة غير صالحة أو منتهية (403)');
          err.code = 'SESSION_FORBIDDEN';
          throw err;
        }
        if (status === 429 || status >= 500) {
          throw Object.assign(new Error(`الخادم رفض مؤقتًا (${status})`), { retryable: true });
        }
        const body = await res.text().catch(() => '');
        throw Object.assign(new Error(`فشل غير متوقع (${status}) ${body.slice(0, 180)}`), { retryable: false });
      } catch (e) {
        if (e.name === 'AbortError') throw e;
        if (e.code === 'SESSION_EXPIRED' || e.code === 'SESSION_FORBIDDEN') throw e;
        attempt += 1;
        if (attempt > retries) throw new Error(`توقّف بعد ${retries} محاولات: ${e.message}`);
        const wait = retryBaseMs * 2 ** (attempt - 1);
        onRetry?.({ attempt, error: e, waitMs: wait });
        await new Promise((r) => setTimeout(r, wait));
        // مزامنة الإزاحة مع الخادم إن أمكن (قد يكون استلم جزءًا ثم انقطع)
        try {
          const synced = await querySessionOffset(sessionUrl, fetchImpl, signal);
          if (typeof synced === 'number' && synced >= 0 && synced < total) offset = synced;
        } catch {
          /* تجاهل: نكمل من إزاحتنا */
        }
      }
    }
  }
  return { ok: true, bytes: total, file: null, finalStatus: 200 };
}

export function csvLine(file, sha, result) {
  const ts = new Date().toISOString();
  return [ts, file.name, file.size, sha, result?.file?.id ?? '', 'uploaded'].join(',');
}
