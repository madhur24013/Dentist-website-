// Tiny static server for local preview with the same security headers as production.
// Usage: node tools/serve.mjs dist/static 5173
import http from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createGzip } from 'node:zlib';
import path from 'node:path';
import { SECURITY_HEADERS } from '../src/data/security.mjs';

const root = path.resolve(process.argv[2] || 'dist/static');
const port = Number(process.argv[3] || 5173);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4', '.ics': 'text/calendar'
};
const COMPRESS = /^(text\/|application\/(json|xml|manifest\+json)|image\/svg)/;
const headers = SECURITY_HEADERS();
headers['Content-Security-Policy'] = headers['Content-Security-Policy'].replace('; upgrade-insecure-requests', '');

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let file;
  try { file = path.join(root, decodeURIComponent(url.pathname)); } catch { res.writeHead(400).end(); return; }
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, 'index.html');
  let status = 200;
  if (!existsSync(file)) { file = path.join(root, '404.html'); status = 404; }
  const type = TYPES[path.extname(file)] || 'application/octet-stream';
  const gzip = COMPRESS.test(type) && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  res.writeHead(status, { ...headers, 'Content-Type': type, 'Cache-Control': 'no-cache', Vary: 'Accept-Encoding', ...(gzip ? { 'Content-Encoding': 'gzip' } : {}) });
  const stream = createReadStream(file);
  (gzip ? stream.pipe(createGzip()) : stream).pipe(res);
}).listen(port, () => console.log(`Serving ${root} at http://localhost:${port}`));
