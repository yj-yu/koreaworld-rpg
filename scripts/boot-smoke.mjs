// 부트 스모크 검사: main에 푸시하기 전에 빌드된 dist/로 게임을 실제로 켜고 몇 초 굴려 본다.
// 확인: 시작 버튼이 뜬다, 시작 후 6초 동안 플레이어,카메라 좌표가 유한하다, 걷기 입력 후에도 유한하다,
// 콘솔 에러와 페이지 예외가 0건이다. 전체 성능 게이트(npm run perf)보다 훨씬 빨라 병합마다 돌린다.
// 사용: npm run build 후 node scripts/boot-smoke.mjs (Python Playwright 필요, PYTHON 환경변수로 경로 지정 가능)
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const DIST = path.resolve('dist');
if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('[FAIL] boot smoke: dist/index.html 없음, 먼저 npm run build'); process.exit(1); }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url || '/').split('?')[0]);
  const f = path.join(DIST, u === '/' ? 'index.html' : u);
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('Not found'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;

const py = `
import json, os, sys, time
from playwright.sync_api import sync_playwright
url = sys.argv[1]
errors = []
args = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"]
kw = {"headless": True, "args": args}
if os.path.exists("/usr/bin/google-chrome"):
    kw["executable_path"] = "/usr/bin/google-chrome"
probe = """() => { const g = window.__game, p = g?.st?.pos, c = g?.camera?.position;
  const v = [p?.x, p?.y, p?.z, c?.x, c?.y, c?.z]; return { ok: v.every(Number.isFinite), v: v.map(n => Number.isFinite(n) ? Math.round(n * 10) / 10 : String(n)), mode: g?.st?.mode }; }"""
out = {"errors": errors, "samples": []}
with sync_playwright() as p:
    b = p.chromium.launch(**kw)
    pg = b.new_page(viewport={"width": 960, "height": 540})
    pg.route("https://cdn.jsdelivr.net/**", lambda r: r.fulfill(status=200, body="", content_type="text/css"))
    pg.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    pg.on("console", lambda m: errors.append("console.error: " + m.text) if m.type == "error" else None)
    t0 = time.time()
    pg.goto(url, wait_until="domcontentloaded", timeout=20000)
    pg.wait_for_function("() => window.__game && document.getElementById('start').style.display === 'block'", timeout=60000)
    out["bootMs"] = int((time.time() - t0) * 1000)
    pg.click("#start")
    for i in range(6):
        pg.wait_for_timeout(1000)
        out["samples"].append(pg.evaluate(probe))
    pg.keyboard.down("KeyW"); pg.wait_for_timeout(1500); pg.keyboard.up("KeyW")
    out["samples"].append(pg.evaluate(probe))
    b.close()
print(json.dumps(out))
`;
const pyFile = path.join(os.tmpdir(), `boot-smoke-${process.pid}.py`);
fs.writeFileSync(pyFile, py);
const res = await new Promise(resolve => {
  const ch = spawn(process.env.PYTHON || 'python3', [pyFile, url], { stdio: ['ignore', 'pipe', 'pipe'] });
  let so = '', se = '';
  ch.stdout.on('data', d => { so += d; }); ch.stderr.on('data', d => { se += d; });
  ch.on('error', e => resolve({ code: 1, so, se: String(e) }));
  ch.on('close', code => resolve({ code, so, se }));
});
fs.rmSync(pyFile, { force: true });
server.close();
if (res.code !== 0) { console.error('[FAIL] boot smoke: Playwright 실행 실패\n' + res.se.slice(-3000)); process.exit(1); }
const r = JSON.parse(res.so.trim().split('\n').pop());
const bad = r.samples.findIndex(s => !s.ok);
const fails = [];
if (bad >= 0) fails.push(`플레이어,카메라 좌표가 유한하지 않음 (샘플 ${bad}): ${JSON.stringify(r.samples[bad])}`);
if (r.errors.length) fails.push(`콘솔 에러 ${r.errors.length}건:\n  ` + r.errors.slice(0, 10).join('\n  '));
if (fails.length) { console.error('[FAIL] boot smoke\n' + fails.join('\n')); process.exit(1); }
console.log(`[PASS] boot smoke: boot ${r.bootMs} ms, 7.5 s 진행 후 좌표 유한 ${JSON.stringify(r.samples.at(-1).v)}, 콘솔 에러 0건`);
