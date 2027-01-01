#!/usr/bin/env node
// 순찰 보고 페이지(out/agent-walk/site)를 이 기계에서 웹으로 보여 준다. 기록이 많아 다른 곳에 올리기 어려울 때 쓴다.
// 사용: node tools/world-patrol/scripts/report-server.mjs [--port 8790] [--host 127.0.0.1,192.168.0.10] [--dir <site 폴더>]
//   --host 를 주지 않으면 이 기계 안에서만(127.0.0.1) 열린다. 바깥에서 보려면 열어 줄 주소를 직접 적는다.
// site 폴더는 순찰이 돌 때마다 다시 만들어지므로, 요청마다 파일을 새로 읽는다. 읽기 전용이고 폴더 밖은 내주지 않는다.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const top = (() => { try { return execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return process.cwd(); } })();
const DIR = path.resolve(arg('dir', path.join(process.env.AGENT_WALK_OUT || path.join(process.env.AGENT_WALK_HOME || top, 'out', 'agent-walk'), 'site')));
const PORT = +arg('port', process.env.PORT || 8790), HOSTS = arg('host', '127.0.0.1').split(',').map(s => s.trim()).filter(Boolean);
const MIME = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.webm': 'video/webm', '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8' };

function handle(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end(); return; }
  let u; try { u = decodeURIComponent((req.url || '/').split('?')[0]); } catch { res.writeHead(400); res.end(); return; }
  const f = path.join(DIR, u.endsWith('/') ? u + 'index.html' : u);
  if (f !== DIR && !f.startsWith(DIR + path.sep)) { res.writeHead(403); res.end(); return; }
  let st; try { st = fs.statSync(f); } catch { st = null; }
  if (!st || !st.isFile()) { // 보고 페이지를 다시 만드는 잠깐 동안에는 파일이 없다
    res.writeHead(u === '/' ? 503 : 404, { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '5' });
    res.end(u === '/' ? '보고 페이지를 다시 만드는 중입니다. 잠시 뒤 새로 고치세요.\nThe report is being rebuilt. Reload in a moment.\n' : 'Not found\n'); return;
  }
  const head = { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ''); // 영상 넘겨 보기
  let a = 0, b = st.size - 1, code = 200;
  if (m && (m[1] || m[2])) {
    if (m[1]) { a = +m[1]; if (m[2]) b = Math.min(b, +m[2]); } else a = Math.max(0, st.size - +m[2]);
    if (a > b || a >= st.size) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); res.end(); return; }
    code = 206; head['Content-Range'] = `bytes ${a}-${b}/${st.size}`;
  }
  head['Content-Length'] = b - a + 1; res.writeHead(code, head);
  if (req.method === 'HEAD' || st.size === 0) { res.end(); return; }
  fs.createReadStream(f, { start: a, end: b }).on('error', () => res.destroy()).pipe(res);
}
for (const h of HOSTS) http.createServer(handle).on('error', e => console.error(`[report-server] ${h}:${PORT} ${e.message}`)).listen(PORT, h, () => console.log(`[report-server] http://${h}:${PORT}/ <- ${DIR}`));
