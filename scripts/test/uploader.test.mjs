/**
 * اختبار أداة الرفع المجزّأ مقابل الخادم الوهمي.
 * node scripts/test/uploader.test.mjs
 */
import crypto from 'node:crypto';
import { createMockDrive } from './mock_drive_resumable.mjs';
import { uploadBlob, querySessionOffset, sha256Hex, clampChunk, validateName } from '../../tools/drive_uploader/uploader.core.mjs';

let pass = 0;
let fail = 0;
const ok = (cond, label, extra = '') => {
  if (cond) {
    pass += 1;
    console.log(`  ✅ ${label}`);
  } else {
    fail += 1;
    console.log(`  ❌ ${label} ${extra}`);
  }
};

function randomBlob(size) {
  const buf = crypto.randomBytes(size);
  return { blob: new Blob([buf]), md5: crypto.createHash('md5').update(buf).digest('hex') };
}

console.log('\n1) قواعد أساسية');
ok(clampChunk(1000) === 256 * 1024, 'أصغر جزء = 256 KiB');
ok(clampChunk(8 * 1024 * 1024) === 8 * 1024 * 1024, '8 MiB يُقبل كما هو');
ok(clampChunk(8 * 1024 * 1024 + 1234) === 8 * 1024 * 1024, 'يُقرّب لأسفل لمضاعف 256 KiB');
ok(validateName('A1_Dupami_CT1.mp4').ok, 'اسم قانوني مقبول');
ok(!validateName('dupami.mp4').ok, 'اسم غير قانوني يُنبَّه');

const server = await createMockDrive();
console.log(`\n2) رفع كامل (6 MiB، أجزاء 1 MiB) — ${server.url}`);
{
  const { blob, md5 } = randomBlob(6 * 1024 * 1024);
  const url = server.sessionUrl('full');
  const res = await uploadBlob({ blob, sessionUrl: url, chunkSize: 1024 * 1024 });
  const s = server.session('full');
  ok(res.ok, 'انتهى بنجاح');
  ok(s.received === blob.size, `الخادم استلم ${s.received}/${blob.size} بايت`);
  ok(s.finalBytes && crypto.createHash('md5').update(s.finalBytes).digest('hex') === md5, 'البايتات المُجمّعة مطابقة (md5)');
  ok(s.parts.length === 6, `عدد الأجزاء = ${s.parts.length}`);
  const sha = await sha256Hex(blob);
  ok(/^[0-9a-f]{64}$/.test(sha), 'SHA-256 يُحسب صحيحًا');
}

console.log('\n3) انقطاع في المنتصف + استئناف تلقائي');
{
  const { blob, md5 } = randomBlob(5 * 1024 * 1024);
  const url = server.sessionUrl('retry');
  let calls = 0;
  const flakyFetch = async (u, init) => {
    calls += 1;
    if (calls === 3) throw new TypeError('network down'); // يفشل جزء واحد
    return fetch(u, init);
  };
  const retries = [];
  const res = await uploadBlob({
    blob,
    sessionUrl: url,
    chunkSize: 1024 * 1024,
    fetchImpl: flakyFetch,
    retryBaseMs: 5,
    onRetry: (r) => retries.push(r),
  });
  const s = server.session('retry');
  ok(res.ok, 'أكمل بعد الفشل');
  ok(retries.length === 1, `محاولة إعادة واحدة (${retries.length})`);
  ok(crypto.createHash('md5').update(s.finalBytes).digest('hex') === md5, 'الملف النهائي سليم رغم الانقطاع');
}

console.log('\n4) استئناف من إزاحة استعلمها الخادم (query)');
{
  const { blob, md5 } = randomBlob(4 * 1024 * 1024);
  const url = server.sessionUrl('resume');
  // نرفع الجزأين الأولين يدويًا ثم نتوقف
  await uploadBlob({ blob: blob.slice(0, 2 * 1024 * 1024), sessionUrl: url.replace('/resume', '/resume'), chunkSize: 1024 * 1024 });
  const s0 = server.session('resume');
  const known = await querySessionOffset(url);
  ok(known === s0.received, `query يعيد الإزاحة ${known}`);
  // الآن نادينا uploadBlob على الملف الكامل مع startOffset من الخادم
  const res = await uploadBlob({ blob, sessionUrl: url, chunkSize: 1024 * 1024, startOffset: known });
  const s = server.session('resume');
  ok(res.ok, 'أكمل الاستئناف');
  ok(crypto.createHash('md5').update(s.finalBytes).digest('hex') === md5, 'الملف المُجمّع مطابق بعد الاستئناف');
}

console.log('\n5) جلسة منتهية (404)');
{
  const { blob } = randomBlob(1024 * 1024);
  let err = null;
  try {
    await uploadBlob({ blob, sessionUrl: `${server.url}/upload/missing/session`, chunkSize: 1024 * 1024, retries: 0 });
  } catch (e) {
    err = e;
  }
  ok(err !== null, 'يرمي خطأً');
  ok(/فشل|404/.test(err?.message || ''), `رسالة مفهومة: ${String(err?.message).slice(0, 60)}`);
}

await server.close();
console.log(`\nالنتيجة: ${pass} ناجح · ${fail} فاشل\n`);
process.exit(fail ? 1 : 0);
