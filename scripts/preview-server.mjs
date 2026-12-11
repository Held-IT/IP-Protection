#!/usr/bin/env node
/**
 * Tiny static server for designing and screenshotting the extension pages
 * outside of Chrome's extension runtime.
 *
 * Every HTML page under /src/ gets scripts/preview/chrome-stub.js injected
 * first, which fakes the few `chrome.*` APIs the pages use. Open for example:
 *
 *   http://localhost:5178/src/popup/popup.html?lang=nl
 *   http://localhost:5178/src/warning/warning.html?domain=grabify.link&service=Grabify&url=https://grabify.link/ABC123
 *
 *   node scripts/preview-server.mjs [port]
 */

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

const STUB = '<script src="/scripts/preview/chrome-stub.js"></script>';

export function startPreviewServer(root, port = 5178) {
  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      const file = normalize(join(root, path === '/' ? '/store/index.html' : path));
      if (!file.startsWith(root + sep)) throw Object.assign(new Error('forbidden'), { code: 'ENOENT' });

      let body = await readFile(file);
      const type = TYPES[extname(file)] || 'application/octet-stream';
      if (extname(file) === '.html' && path.startsWith('/src/')) {
        body = body.toString('utf8').replace(/<head>/i, `<head>\n${STUB}`);
      }
      res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' });
      res.end(body);
    } catch (error) {
      res.writeHead(error.code === 'ENOENT' ? 404 : 500, { 'content-type': 'text/plain' });
      res.end(String(error.message));
    }
  });

  return new Promise((resolvePromise) => {
    server.listen(port, '127.0.0.1', () => {
      resolvePromise({ port: server.address().port, close: () => server.close() });
    });
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const { port } = await startPreviewServer(root, Number(process.argv[2]) || 5178);
  console.log(`Preview server on http://localhost:${port}/`);
}
