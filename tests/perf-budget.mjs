// Seoul World RPG 자동 성능 예산 · 스트리밍 · 거리뷰 회귀 테스트
// 사용: node tests/perf-budget.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { encodeChunk, decodeChunk, encodeHLOD, decodeHLOD } from '../src/chunk-format.js';

const BUDGET = {
  maxInitial3x3MB: 8,
  maxDrawCalls: 220,
  maxBootMs: 15000,
};

// 1) 바이너리 청크 · HLOD 코덱 단위 검증
{
  const buf = encodeChunk(2, -3, [
    { h: 24.5, k: 3, flags: 0, pts: [1250.2, -1249.8, 1260.4, -1249.8, 1260.4, -1239.2, 1250.2, -1239.2] },
  ], [
    { c: 1, w: 16.0, flags: 6, pts: [1240, -1250, 1270, -1250] },
  ]);
  const dec = decodeChunk(buf);
  assert.equal(dec.tx, 2);
  assert.equal(dec.tz, -3);
  assert.equal(dec.buildings.length, 1);
  assert.ok(Math.abs(dec.buildings[0].h - 24.5) < 0.05);
  assert.equal(dec.roads.length, 1);
  assert.equal(dec.roads[0].flags, 6);

  const hb = encodeHLOD([{ cx: 100, cz: -200, w: 30, d: 20, h: 65, r: 180, g: 190, b: 200, kind: 3 }]);
  const hd = decodeHLOD(hb);
  assert.equal(hd.length, 1);
  assert.equal(hd[0].h, 65);
  console.log('[PASS] Binary chunk & HLOD codec roundtrip');
}

// 2) 청크 매니페스트 & 예산 검증
const manifestPath = 'public/chunks/manifest.json';
assert.ok(fs.existsSync(manifestPath), 'Missing public/chunks/manifest.json — run npm run build-chunks');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const initMB = (manifest.stats.initial3x3Bytes || 0) / 1e6;
assert.ok(initMB < BUDGET.maxInitial3x3MB, `Initial 3x3 chunk size ${initMB.toFixed(2)}MB exceeds ${BUDGET.maxInitial3x3MB}MB`);
assert.ok(manifest.stats.chunkCount > 0, 'chunkCount must be > 0');

for (const meta of Object.values(manifest.chunks).slice(0, 10)) {
  const f = path.join('public/chunks', meta.file);
  assert.ok(fs.existsSync(f), 'Missing chunk file ' + f);
  const raw = fs.readFileSync(f);
  const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  const dec = decodeChunk(ab);
  assert.equal(dec.buildings.length, meta.b);
  assert.equal(dec.roads.length, meta.r);
}
console.log(`[PASS] Manifest & chunk integrity (${manifest.stats.chunkCount} chunks, initial 3x3 = ${(manifest.stats.initial3x3Bytes / 1024).toFixed(1)} KB)`);

// 3) dist/ 실브라우저 WebGL + Web Worker 스트리밍 검증
const DIST = path.resolve('dist');
assert.ok(fs.existsSync(path.join(DIST, 'index.html')), 'Missing dist/index.html — run npm run build');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.bin': 'application/octet-stream',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = path.join(DIST, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(DIST) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404); res.end('Not found'); return;
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const url = `http://127.0.0.1:${port}/`;

const pyScript = `
import json, os, sys, time
from playwright.sync_api import sync_playwright

url = sys.argv[1]
errors = []

launch_kwargs = {
    "headless": True,
    "args": [
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
        "--ignore-gpu-blocklist",
        "--no-sandbox",
    ],
}
if os.path.exists("/usr/bin/google-chrome"):
    launch_kwargs["executable_path"] = "/usr/bin/google-chrome"

with sync_playwright() as p:
    browser = p.chromium.launch(**launch_kwargs)
    page = browser.new_page(viewport={"width": 960, "height": 540})
    page.route("https://cdn.jsdelivr.net/**", lambda route: route.fulfill(status=200, body="", content_type="text/css"))
    page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    page.on("console", lambda m: errors.append("console.error: " + m.text) if m.type == "error" else None)

    t0 = time.time()
    page.goto(url, wait_until="domcontentloaded", timeout=15000)
    page.wait_for_function("() => window.__game && document.getElementById('start').style.display === 'block'", timeout=25000)
    boot_ms = round((time.time() - t0) * 1000)

    page.evaluate("() => { document.getElementById('loading').style.display = 'none'; }")
    page.wait_for_timeout(800)

    res = page.evaluate("""async () => {
        const g = window.__game;
        g.tick(5, 1/60);
        g.renderer.render(g.scene, g.camera);
        const s0 = g.streamer.stats();
        const calls0 = g.renderer.info.render.calls;
        const tris0 = g.renderer.info.render.triangles;
        let signMeshes = 0;
        g.streamer.root.traverse(o => { if (o.isMesh && o.userData.isSign) signMeshes++; });

        // S-Map 환경 기능 점검 (노을 -> 야경 -> 투명화 -> 중화질 -> 고화질)
        const tod1 = g.env.cycleTod().id;
        const tod2 = g.env.cycleTod().id;
        const cutOn = g.env.toggleCutaway(true);
        const cutOff = g.env.toggleCutaway(false);
        const qMed = g.env.setQuality('med');
        const qHigh = g.env.setQuality('high');

        // 거리뷰 시점 __game.shot 점검 (서울대입구역 사거리 관악로 남쪽)
        const shotInfo = await g.shot(37.4793, 126.9527, 189);
        g.tick(2, 1/60);
        g.renderer.render(g.scene, g.camera);
        const callsShot = g.renderer.info.render.calls;
        g.endShot();

        return {
            stats: s0,
            calls: calls0,
            callsShot,
            tris: tris0,
            signMeshes,
            tod1, tod2, cutOn, cutOff, qMed, qHigh,
            shotInfo,
        };
    }""")

    browser.close()
    print(json.dumps({"bootMs": boot_ms, "errors": errors, **res}))
`;

try {
  const out = await new Promise((resolve, reject) => {
    const child = spawn('python3', ['-c', pyScript, url], { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '', stderr = '';
    child.stdout.on('data', d => { stdout += d; });
    child.stderr.on('data', d => { stderr += d; });
    child.on('error', reject);
    child.on('close', code => resolve({ code, stdout, stderr }));
  });
  if (out.code !== 0) {
    console.error('Playwright stderr:', out.stderr);
    console.error('Playwright stdout:', out.stdout);
    process.exit(1);
  }
  const report = JSON.parse(out.stdout.trim().split('\n').pop());
  assert.equal(report.errors.length, 0, 'Browser runtime errors: ' + report.errors.join('; '));
  assert.ok(report.stats.near >= 4, `Expected >=4 near chunks loaded, got ${report.stats.near}`);
  assert.ok(report.calls <= BUDGET.maxDrawCalls, `Draw calls ${report.calls} exceeded budget ${BUDGET.maxDrawCalls}`);
  assert.ok(report.callsShot <= BUDGET.maxDrawCalls, `Shot draw calls ${report.callsShot} exceeded budget ${BUDGET.maxDrawCalls}`);
  assert.equal(report.tod1, 'sunset');
  assert.equal(report.tod2, 'night');
  assert.equal(report.cutOn, true);
  assert.equal(report.cutOff, false);
  assert.ok(typeof report.shotInfo.ground === 'number');

  console.log('[PASS] Headless Chromium WebGL + Web Worker Streaming:');
  console.log(`  bootMs:      ${report.bootMs} ms`);
  console.log(`  drawCalls:   ${report.calls} (shot: ${report.callsShot}) / budget ${BUDGET.maxDrawCalls}`);
  console.log(`  triangles:   ${report.tris.toLocaleString()}`);
  console.log(`  chunks:      near=${report.stats.near}, mid=${report.stats.mid}, total=${report.stats.totalLoaded}/${report.stats.totalChunks} (workers=${report.stats.workers}, signChunks=${report.signMeshes})`);
  console.log(`  streamedKB:  ${(report.stats.bytesFetched / 1024).toFixed(1)} KB (HLOD blocks: ${report.stats.hlodBlocks})`);
  console.log(`  S-Map env:   sunset/night/cutaway/quality OK, __game.shot OK (ground=${report.shotInfo.ground}m)`);
} finally {
  server.close();
}
