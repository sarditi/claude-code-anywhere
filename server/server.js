// claude-code-anywhere — WebSocket <-> PTY bridge.
//
// Binds to 127.0.0.1 only (cloudflared connects locally). Serves the built client and a
// /ws WebSocket that attaches to the real interactive `claude` running inside a tmux
// session. ANTHROPIC_API_KEY is stripped from the harness env so it uses the subscription
// login (not API billing). On WS close the PTY (a tmux *client*) is killed, which detaches
// — the tmux session and the harness keep running.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { WebSocketServer } from 'ws';
import { spawnHarness, sessionLabel } from './harness/index.js';
import { verifyAccessJwt } from './access.js';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));

// --- minimal .env loader (no dependency) ---
try {
  for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split('\n')) {
    const m = line.match(/^\s*([\w.]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch { /* no .env — fine */ }

const HOST = process.env.CCA_HOST || '127.0.0.1';
const PORT = parseInt(process.env.CCA_PORT || '7771', 10);
const CLIENT_DIR = path.resolve(__dirname, '../client/dist');
const SESSION = process.env.CCA_SESSION || process.env.CCA_TMUX_SESSION || 'claude';
const STRIP_ENV = (process.env.CCA_STRIP_ENV ?? 'ANTHROPIC_API_KEY')
  .split(',').map((s) => s.trim()).filter(Boolean);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.png': 'image/png', '.webmanifest': 'application/manifest+json',
};

function serveStatic(req, res) {
  let pathname = decodeURIComponent(url.parse(req.url).pathname);
  if (pathname === '/') pathname = '/index.html';
  const file = path.join(CLIENT_DIR, pathname);
  if (!file.startsWith(CLIENT_DIR)) { res.writeHead(403); return res.end('forbidden'); }
  fs.readFile(file, (err, data) => {
    if (err) {
      // SPA fallback / not-built hint
      fs.readFile(path.join(CLIENT_DIR, 'index.html'), (e2, idx) => {
        if (e2) { res.writeHead(404); return res.end('client not built — run `npm run build` in client/'); }
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(idx);
      });
      return;
    }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}

const server = http.createServer(serveStatic);
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', async (req, socket, head) => {
  if (url.parse(req.url).pathname !== '/ws') { socket.destroy(); return; }
  try {
    await verifyAccessJwt(req.headers);            // no-op unless CF_ACCESS_* are configured
  } catch (e) {
    console.warn('[cca] Access JWT rejected:', e.message);
    socket.write('HTTP/1.1 403 Forbidden\r\n\r\n'); socket.destroy(); return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
});

wss.on('connection', (ws) => {
  const env = { ...process.env };
  for (const k of STRIP_ENV) delete env[k];        // force subscription auth
  env.TERM = 'xterm-256color';

  let term;
  try {
    term = spawnHarness({ cols: 80, rows: 24, env, session: SESSION });
  } catch (e) {
    console.error('[cca] failed to spawn harness:', e.message);
    try {
      ws.send(JSON.stringify({ t: 'o', d: `\r\n\x1b[31m[claude-code-anywhere] failed to start harness: ${e.message}\x1b[0m\r\n` }));
      ws.send(JSON.stringify({ t: 'exit' }));
    } catch { /* already closed */ }
    ws.close();
    return;
  }

  term.onData((d) => { try { ws.send(JSON.stringify({ t: 'o', d })); } catch { /* closed */ } });
  term.onExit(() => { try { ws.send(JSON.stringify({ t: 'exit' })); ws.close(); } catch { /* */ } });

  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw.toString()); } catch { return; }
    if (m.t === 'i') term.write(m.d);
    else if (m.t === 'r' && m.c > 0 && m.r > 0) { try { term.resize(m.c, m.r); } catch { /* */ } }
  });
  ws.on('close', () => { try { term.kill(); } catch { /* */ } });  // detach; session survives

  ws.send(JSON.stringify({ t: 'o', d: `\r\n\x1b[2m[claude-code-anywhere] attached to ${sessionLabel(SESSION)}\x1b[0m\r\n` }));
});

server.listen(PORT, HOST, () => {
  console.log(`[cca] listening on http://${HOST}:${PORT}  (ws /ws, ${sessionLabel(SESSION)})`);
  if (STRIP_ENV.length) console.log(`[cca] stripping ${STRIP_ENV.join(', ')} from harness env (subscription auth)`);
  if (!process.env.CF_ACCESS_AUD) console.log('[cca] Access-JWT check OFF — relying on tunnel + Access gate (set CF_ACCESS_* to enable)');
});
