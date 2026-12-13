import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DATA_DIR, ROOT_DIR } from './config.mjs';
import { readSuggestions, saveSuggestion } from './suggestions-store.mjs';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
};

// Public static files allowlist prefixes (never expose backend/, .env, or private data)
const PUBLIC_FILES = new Set([
  '/index.html',
  '/archive.html',
  '/manifest.json',
  '/sw.js',
  '/data/editions.json',
  '/data/learning-history.json',
  '/data/maharashtra-profiles.json',
  '/data/whos-who.json'
]);

const PUBLIC_PREFIXES = ['/css/', '/js/', '/assets/', '/editions/'];

function isPublicStaticPath(urlPath) {
  if (PUBLIC_FILES.has(urlPath)) return true;
  return PUBLIC_PREFIXES.some((prefix) => urlPath.startsWith(prefix));
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

function readBody(req, limitBytes = 32 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limitBytes) {
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

export function createAppServer() {
  return http.createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://localhost');
      let pathname = decodeURIComponent(reqUrl.pathname);

      if (pathname === '/') pathname = '/index.html';

      if (pathname === '/api/health') {
        return sendJson(res, 200, { ok: true, service: 'the-daily-intelligence-desk', time: new Date().toISOString() });
      }

      if (pathname === '/api/status' && req.method === 'GET') {
        const meta = JSON.parse(await fs.readFile(path.join(DATA_DIR, 'editions.json'), 'utf8'));
        return sendJson(res, 200, {
          ok: true,
          lastSuccessfulUpdate: meta.lastSuccessfulUpdate,
          updateStatus: meta.updateStatus,
          latestDate: meta.latestDate,
          editionCount: (meta.editions || []).length
        });
      }

      if (pathname === '/api/suggestions' && req.method === 'POST') {
        const raw = await readBody(req);
        let body;
        try {
          body = JSON.parse(raw || '{}');
        } catch {
          return sendJson(res, 400, { ok: false, error: 'Invalid JSON request body' });
        }
        const saved = await saveSuggestion({
          category: body.category,
          message: body.message,
          page: body.page
        });
        return sendJson(res, 201, {
          ok: true,
          id: saved.id,
          submittedAt: saved.submittedAt,
          sheetSynced: saved.syncedToSheets
        });
      }

      if (pathname === '/api/suggestions' && req.method === 'GET') {
        const list = await readSuggestions();
        return sendJson(res, 200, { ok: true, count: list.length, suggestions: list });
      }

      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
      }

      if (!isPublicStaticPath(pathname)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Not found');
      }

      const resolved = path.resolve(ROOT_DIR, '.' + pathname);
      if (!resolved.startsWith(path.resolve(ROOT_DIR))) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Forbidden');
      }

      const content = await fs.readFile(resolved);
      const ext = path.extname(resolved).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'X-Content-Type-Options': 'nosniff'
      });
      return req.method === 'HEAD' ? res.end() : res.end(content);
    } catch (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Not found');
      }
      const status = err.statusCode || 500;
      return sendJson(res, status, { ok: false, error: err.message || 'Internal server error' });
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const port = Number(process.env.PORT) || 3000;
  const host = process.env.HOST || '0.0.0.0';
  const server = createAppServer();
  server.listen(port, host, () => {
    console.log(`The Daily Intelligence Desk running at http://localhost:${port}`);
  });
}
