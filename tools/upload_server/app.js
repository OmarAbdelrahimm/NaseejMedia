/* رفع مجزّأ قابل للاستكمال — صفحة العميل (بلا مكتبات خارجية) */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const S = {
    token: sessionStorage.getItem('naseej.token') || '',
    chunk: 4 * 1024 * 1024,
    maxMB: 4096,
    items: [],
    busy: false,
    abort: null,
  };

  const fmt = (n) => {
    if (!Number.isFinite(n)) return '—';
    const u = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    let v = n;
    while (v >= 1024 && i < u.length - 1) { v /= 1024; i += 1; }
    return `${v.toFixed(v >= 10 || i === 0 ? 0 : 1)} ${u[i]}`;
  };
  const fmtTime = (s) => {
    if (!Number.isFinite(s) || s < 0) return '—';
    const t = Math.round(s);
    const m = Math.floor(t / 60);
    if (m >= 60) return `${Math.floor(m / 60)}س ${m % 60}د`;
    return m ? `${m}د ${String(t % 60).padStart(2, '0')}ث` : `${t}ث`;
  };

  // ---------- API ----------
  async function api(path, { method = 'GET', body, raw, headers = {} } = {}) {
    const res = await fetch(path, {
      method,
      headers: { 'x-upload-token': S.token, ...(body ? { 'content-type': 'application/json' } : {}), ...headers },
      body: raw ?? (body ? JSON.stringify(body) : undefined),
    });
    let data = {};
    try { data = await res.json(); } catch { /* empty */ }
    if (!res.ok) {
      const err = new Error(data.message || data.error || `HTTP ${res.status}`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  // ---------- gate ----------
  $('btnCode').onclick = async () => {
    const code = $('code').value.trim().toUpperCase();
    if (!code) return;
    S.token = code;
    try {
      await api('/api/health');
      sessionStorage.setItem('naseej.token', code);
      enter();
    } catch (e) {
      S.token = '';
      sessionStorage.removeItem('naseej.token');
      $('gateMsg').textContent = e.status === 401 ? 'رمز غير صحيح' : e.message;
      $('gateMsg').className = 'muted warn';
    }
  };
  $('code').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('btnCode').click(); });

  async function boot() {
    const fromUrl = new URLSearchParams(location.search).get('t');
    if (fromUrl && !S.token) S.token = fromUrl.trim().toUpperCase();
    if (S.token) {
      try {
        await api('/api/health');
        return enter();
      } catch {
        S.token = '';
        sessionStorage.removeItem('naseej.token');
      }
    }
    $('gate').classList.remove('hidden');
  }

  async function enter() {
    const h = await api('/api/health');
    S.maxMB = h.maxFileMB;
    S.chunk = h.chunkBytes;
    $('limits').textContent = `الحد الأقصى ${h.maxFileMB} MB للملف · الجزء ${h.chunkMB} MiB · مساحة حرة ${h.freeGB} GB`;
    $('gate').classList.add('hidden');
    $('main').classList.remove('hidden');
  }

  // ---------- اختيار الملفات ----------
  const drop = $('drop');
  drop.onclick = () => $('picker').click();
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('hot'); };
  drop.ondragleave = () => drop.classList.remove('hot');
  drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('hot'); addFiles(e.dataTransfer.files); };
  $('picker').onchange = () => addFiles($('picker').files);

  function addFiles(list) {
    for (const file of list) {
      if (S.items.some((i) => i.file.name === file.name && i.file.size === file.size && i.status !== 'err')) continue;
      if (file.size > S.maxMB * 1024 * 1024) {
        S.items.push({ file, status: 'err', progress: 0, msg: `أكبر من الحد (${S.maxMB} MB)`, name: file.name });
        continue;
      }
      S.items.push({ file, name: file.name, status: 'wait', progress: 0, received: 0, speed: 0, eta: Infinity, msg: '', sha: '', result: null });
    }
    render();
  }

  // ---------- بصمة جزئية للتحقق من «نفس الملف» ----------
  async function fingerprint(file) {
    const head = file.slice(0, 65536);
    const tail = file.slice(Math.max(0, file.size - 65536));
    const buf = new Uint8Array(file.size > 0 ? 65536 * 2 + 8 : 8);
    const hv = new Uint8Array(await head.arrayBuffer());
    const tv = new Uint8Array(await tail.arrayBuffer());
    buf.set(hv, 0);
    buf.set(tv, hv.length);
    const dv = new DataView(buf.buffer);
    dv.setUint32(buf.length - 8, file.size >>> 0);
    dv.setUint32(buf.length - 4, Math.floor(file.size / 4294967296));
    const d = await crypto.subtle.digest('SHA-256', buf.buffer);
    return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  async function fullSha256(file) {
    const d = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
    return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  // ---------- رفع ملف واحد ----------
  async function uploadOne(it) {
    it.status = 'run';
    it.msg = 'تجهيز الجلسة…';
    render();

    const fp = await fingerprint(it.file);
    const session = await api('/api/session', {
      method: 'POST',
      body: { name: it.file.name, size: it.file.size, fp, chunkSize: S.chunk },
    });
    it.sessionId = session.id;
    it.chunkSize = session.chunkBytes;
    it.received = session.received || 0;
    if (session.resume && it.received > 0) it.msg = `استئناف من ${fmt(it.received)}`;

    const started = Date.now();
    let lastTick = started;
    let lastBytes = it.received;
    it.status = 'run';

    while (it.received < it.file.size) {
      if (S.abort?.signal.aborted) throw Object.assign(new Error('paused'), { paused: true });
      const start = it.received;
      const end = Math.min(start + it.chunkSize, it.file.size);
      const part = it.file.slice(start, end);
      let attempt = 0;

      for (;;) {
        try {
          const res = await api(`/api/session/${it.sessionId}?offset=${start}`, {
            method: 'PUT',
            raw: part,
            headers: { 'content-type': 'application/octet-stream' },
          });
          it.received = res.received;
          it.msg = '';
          break;
        } catch (e) {
          if (e.status === 409 && e.data?.received !== undefined) {
            it.received = e.data.received; // مزامنة مع الخادم
            break;
          }
          attempt += 1;
          if (attempt > 6) throw new Error(`توقّف عند الجزء ${Math.floor(start / it.chunkSize) + 1}: ${e.message}`);
          it.msg = `إعادة محاولة (${attempt})…`;
          render();
          await new Promise((r) => setTimeout(r, 700 * 2 ** (attempt - 1)));
        }
      }

      const now = Date.now();
      const dt = (now - lastTick) / 1000;
      if (dt > 0.4) {
        const inst = (it.received - lastBytes) / dt;
        it.speed = it.speed ? it.speed * 0.7 + inst * 0.3 : inst;
        lastTick = now;
        lastBytes = it.received;
      }
      it.progress = it.received / it.file.size;
      it.eta = it.speed > 1024 ? (it.file.size - it.received) / it.speed : Infinity;
      it.chunkNo = Math.floor(it.received / it.chunkSize) + (it.received === it.file.size ? 0 : 1);
      it.chunkTotal = Math.ceil(it.file.size / it.chunkSize);
      render();
    }

    it.msg = 'تحقق نهائي…';
    render();
    let sha = null;
    if ($('hashChk').checked && it.file.size <= 1024 * 1024 * 1024) {
      try { sha = await fullSha256(it.file); } catch { sha = null; }
    }
    const fin = await api(`/api/session/${it.sessionId}/finish`, { method: 'POST', body: { sha256: sha } });
    it.result = fin;
    it.sha = fin.sha256;
    it.status = 'done';
    it.progress = 1;
    it.eta = 0;
    it.msg = '';
    render();
  }

  // ---------- القائمة ----------
  function pill(it) {
    const map = { wait: ['wait', 'في الانتظار'], run: ['run', 'جارٍ'], pause: ['pause', 'موقوف'], done: ['done', 'تم ✓'], err: ['err', 'خطأ'] };
    const [c, t] = map[it.status] || map.wait;
    return `<span class="pill ${c}">${t}</span>`;
  }

  function render() {
    const q = $('queue');
    if (!S.items.length) { q.innerHTML = '<p class="muted">لا ملفات بعد.</p>'; return; }
    q.innerHTML = S.items.map((it, i) => `
      <div class="item">
        <div class="top"><span class="name">${it.name}</span><span class="muted">${fmt(it.file.size)}</span>${pill(it)}</div>
        <div class="bar"><i style="width:${(it.progress * 100).toFixed(1)}%"></i></div>
        <div class="meta">
          <span>${(it.progress * 100).toFixed(1)}%</span>
          <span>${it.received ? fmt(it.received) + ' / ' + fmt(it.file.size) : ''}</span>
          <span>${it.speed ? fmt(it.speed) + '/ث' : ''}</span>
          <span>${Number.isFinite(it.eta) && it.speed ? 'متبقي ' + fmtTime(it.eta) : ''}</span>
          ${it.chunkNo ? `<span>جزء ${it.chunkNo}/${it.chunkTotal}</span>` : ''}
          ${it.msg ? `<span class="muted">${it.msg}</span>` : ''}
        </div>
        ${it.status === 'run' || it.status === 'wait' || it.status === 'pause'
          ? `<div class="row" style="margin-top:8px">
               ${it.status === 'run' ? `<button data-act="pause" data-i="${i}">إيقاف</button>` : `<button data-act="start" data-i="${i}" class="primary">${it.status === 'pause' ? 'استئناف' : 'ابدأ'}</button>`}
               ${it.status === 'pause' ? `<button data-act="cancel" data-i="${i}">إلغاء</button>` : ''}
             </div>`
          : ''}
        ${it.result ? `<div class="meta" style="margin-top:8px;display:block">
            <div class="okc">تم الحفظ في: <code>${it.result.path}</code></div>
            <div>الحجم: ${fmt(it.result.size)}</div>
            <div class="muted" style="direction:ltr;text-align:left">sha256: ${it.result.sha256}</div>
            ${it.result.shaMatch === null
              ? '<div class="muted">لم تُحسب بصمة في المتصفح — تحقّقتُ من الحجم والبصمة على الخادم فقط.</div>'
              : it.result.shaMatch
                ? '<div class="okc">بصمة المتصفح = بصمة الخادم ✓ (تطابق أثناء النقل)</div>'
                : '<div class="warn">اختلاف البصمات — أبلغني فورًا ولا تعتمد الملف.</div>'}
          </div>` : ''}
      </div>`).join('');
  }

  $('queue').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const i = Number(btn.dataset.i);
    const it = S.items[i];
    if (btn.dataset.act === 'pause') { S.abort?.abort(); return; }
    if (btn.dataset.act === 'cancel') {
      if (it.sessionId) await api(`/api/session/${it.sessionId}/abort`, { method: 'POST' }).catch(() => {});
      S.items.splice(i, 1);
      return render();
    }
    if (btn.dataset.act === 'start') {
      if (S.busy) return;
      S.busy = true;
      S.abort = new AbortController();
      try {
        await uploadOne(it);
      } catch (err) {
        if (err.paused) { it.status = 'pause'; it.msg = 'موقوف — اضغط استئناف'; }
        else { it.status = 'err'; it.msg = err.message; }
      } finally {
        S.busy = false;
        S.abort = null;
        render();
      }
    }
  });

  boot();
})();
