/**
 * خادم وهمي يقلّد بروتوكول Drive Resumable Upload — لاختبار أداة الرفع محليًا.
 * PUT /upload/session/:id
 *   X-Goog-Upload-Command: upload | upload, finalize | query
 *   X-Goog-Upload-Offset: <bytes>
 * يردّ: 308 (active) · 200 (final) · 400 (فجوة/إزاحة خطأ)
 */
import http from 'node:http';

export function createMockDrive({ port = 0, onChunk } = {}) {
  const sessions = new Map();

  function getSession(id) {
    if (!sessions.has(id)) sessions.set(id, { parts: [], received: 0, done: false });
    return sessions.get(id);
  }

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const cors = {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'PUT, POST, OPTIONS',
      'access-control-allow-headers': 'content-type, x-goog-upload-command, x-goog-upload-offset, x-goog-upload-total-size',
      'access-control-expose-headers': 'range, x-goog-upload-status',
    };

    if (req.method === 'OPTIONS') {
      res.writeHead(204, cors).end();
      return;
    }

    const m = /^\/upload\/session\/(.+)$/.exec(url.pathname);
    if (req.method !== 'PUT' || !m) {
      res.writeHead(404, cors).end('no route');
      return;
    }

    const id = m[1];
    const s = getSession(id);
    const command = String(req.headers['x-goog-upload-command'] || 'upload');
    const offset = Number(req.headers['x-goog-upload-offset'] || 0);

    if (command === 'query') {
      if (s.received === 0) {
        res.writeHead(200, { ...cors, 'x-goog-upload-status': 'active' }).end('');
        return;
      }
      res
        .writeHead(200, {
          ...cors,
          'x-goog-upload-status': 'active',
          range: `bytes=0-${s.received - 1}`,
        })
        .end('');
      return;
    }

    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks);

    if (offset !== s.received) {
      res
        .writeHead(400, { ...cors, 'x-goog-upload-status': 'active' })
        .end(`offset mismatch: expected ${s.received} got ${offset}`);
      return;
    }

    s.parts.push(body);
    s.received += body.length;
    onChunk?.({ id, offset, length: body.length, command });

    if (command.includes('finalize')) {
      const all = Buffer.concat(s.parts);
      s.done = true;
      s.finalBytes = all;
      s.finalMd5 = (await import('node:crypto')).createHash('md5').update(all).digest('hex');
      res
        .writeHead(200, { ...cors, 'x-goog-upload-status': 'final', 'content-type': 'application/json; charset=utf-8' })
        .end(JSON.stringify({ id: `mock-${id}`, name: 'uploaded.bin', size: all.length, webViewLink: `mock://${id}` }));
      return;
    }

    res
      .writeHead(308, {
        ...cors,
        'x-goog-upload-status': 'active',
        range: `bytes=0-${s.received - 1}`,
      })
      .end('');
  });

  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        url: `http://127.0.0.1:${addr.port}`,
        sessionUrl: (id) => `http://127.0.0.1:${addr.port}/upload/session/${id}`,
        session: getSession,
        close: () => new Promise((r) => server.close(r)),
      });
    });
  });
}
