// Local game server. Loopback only, by design: nothing on the network can reach it.
import http from 'node:http'; import fs from 'node:fs/promises'; import path from 'node:path'; import { execFile } from 'node:child_process'; import { bundle, ROOT } from './bundle.mjs';
const dev = process.argv.includes('--dev'), HOST = '127.0.0.1', PORT = +(process.env.PORT || 5191), MIME = { '.webp': 'image/webp', '.bin': 'application/octet-stream', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
let js = null; const names = {}; for (const d of ['assets', 'clips']) names[d] = new Set(await fs.readdir(path.join(ROOT, d)));
export const server = http.createServer(async (q, s) => { try { const u = new URL(q.url, 'http://x').pathname; const send = (type, body) => { s.writeHead(200, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); s.end(body); };
  if (u === '/') return send('text/html; charset=utf-8', await fs.readFile(path.join(ROOT, 'index.html'))); if (u === '/game.js') { if (dev || !js) js = await bundle(!dev, dev); return send('text/javascript; charset=utf-8', js); }
  if (u === '/licenses.txt') return send('text/plain; charset=utf-8', await fs.readFile(path.join(ROOT, 'licenses.txt')));
  const [, d, n] = u.match(/^\/(assets|clips)\/([^/]+)$/) ?? []; if (d && names[d].has(n)) return send(MIME[path.extname(n)] || 'application/octet-stream', await fs.readFile(path.join(ROOT, d, n))); s.writeHead(404); s.end('Not found'); // only exact names from these two folders are ever served
} catch (e) { console.error(e.message); s.writeHead(500); s.end('Build error: see terminal'); } });
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is busy. Try: PORT=${PORT + 1} npm start` : e.message); process.exit(1); });
server.listen(PORT, HOST, () => { console.log(`HALYARD is running at http://${HOST}:${PORT}  (Ctrl+C to stop)`); if (process.argv.includes('--open')) execFile(process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open', [`http://${HOST}:${PORT}`], () => {}); });
