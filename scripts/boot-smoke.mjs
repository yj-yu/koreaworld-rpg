// 부트 스모크 검사: main에 푸시하기 전에 빌드된 dist/로 게임을 실제로 켜고 몇 초 굴려 본다.
// 확인: 시작 버튼이 뜬다, 시작과 이동 입력 전후에 플레이어와 카메라 좌표가 유한하다,
// 콘솔 에러와 페이지 예외가 0건이다. 휴대폰 크기로 평양에서도 켜 본다. 전체 성능 게이트(npm run perf)보다 훨씬 빨라 병합마다 돌린다.
// 사용: npm run build 후 node scripts/boot-smoke.mjs (Python Playwright 필요, PYTHON 환경변수로 경로 지정 가능)
import { python } from './lib/python.mjs';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

// SMOKE_URL checks a page that is already published (scripts/live-check.mjs) in place of dist/.
const live = process.env.SMOKE_URL;
const DIST = path.resolve('dist');
if (!live && !fs.existsSync(path.join(DIST, 'index.html'))) { console.error('[FAIL] boot smoke: dist/index.html 없음, 먼저 npm run build'); process.exit(1); }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url || '/').split('?')[0]);
  const f = path.join(DIST, u === '/' ? 'index.html' : u);
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('Not found'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
if (!live) await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = live || `http://127.0.0.1:${server.address().port}/`;

const py = `
import json, os, sys, time
from playwright.sync_api import sync_playwright
url = sys.argv[1]
base = url.split("?")[0]
errors = []
args = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"]
# On CPU-only hosts, Chromium can composite the page in software and keep SwiftShader for WebGL.
if os.environ.get("SWIFTSHADER_WEBGL_ONLY") == "1":
    args[1] = "--use-angle=swiftshader-webgl"
kw = {"headless": True, "args": args}
if os.path.exists("/usr/bin/google-chrome"):
    kw["executable_path"] = "/usr/bin/google-chrome"
probe = """() => { const g = window.__game, p = g?.st?.pos, c = g?.camera?.position;
  const v = [p?.x, p?.y, p?.z, c?.x, c?.y, c?.z]; return { ok: v.every(Number.isFinite), v: v.map(n => Number.isFinite(n) ? Math.round(n * 10) / 10 : String(n)), mode: g?.st?.mode }; }"""
out = {"errors": errors, "samples": []}
# A 5xx answer that the game asked for again and got is no fault of the page. What it never got stays an error, with its address.
missing = {}
def listen(page, name):
    path = lambda u: u.split("?")[0]
    def said(m):
        if m.type != "error": return
        address = (m.location or {}).get("url", "")
        if "status of 5" in m.text and address: missing[path(address)] = name + ": " + m.text + " " + address
        else: errors.append(name + ": " + m.text)
    page.on("console", said)
    page.on("response", lambda a: missing.pop(path(a.url), None) if a.status < 400 else None)
# Trace from the page, not a second Playwright polling loop. A blocked page may
# never answer an evaluate() after timeout. Keep the last samples on stderr.
def trace(page, name, start):
    if not os.environ.get("BOOT_TRACE"): return
    def log(message):
        if message.text.startswith(("[boot]", "[load]", "[walk]")):
            print(name, round(time.time() - start, 2), message.text, file=sys.stderr, flush=True)
    page.on("console", log)
    page.add_init_script("""if (window === top) addEventListener('DOMContentLoaded', () => {
      const byId = id => document.getElementById(id), label = byId('lmsg');
      if (label) new MutationObserver(() => console.log('[boot]', label.textContent)).observe(label, {childList:true, subtree:true});
      setInterval(() => {
        const g = window.__game, q = g?.streamer?.stats?.();
        console.debug('[load]', JSON.stringify({
          pct: byId('ld-pct')?.textContent, open: byId('loading')?.style.display === 'none',
          world: g?.worldFrames, draw: g?.renderer?.info?.render?.frame, w: g?.keys?.has?.('KeyW'),
          inFlight: q?.inFlight, queued: q?.queued, commit: q?.commitQueueLen, upload: g?.streamer?.pendingUploads,
          work: window.__koopWork?.pending, shaders: g?.renderer?.unfinished,
          cars: g?.made?.('traffic'), npc: g?.made?.('npc')
        }));
      }, 4000);
    })""")
def settle(page):
    end = time.time() + 5
    while missing and time.time() < end: page.wait_for_timeout(250)
    errors.extend(missing.values()); missing.clear()
with sync_playwright() as p:
    b = p.chromium.launch(**kw)
    pg = b.new_page(viewport={"width": 960, "height": 540}, reduced_motion="reduce")
    pg.route("https://cdn.jsdelivr.net/**", lambda r: r.fulfill(status=200, body="", content_type="text/css"))
    pg.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    pg.on("request", lambda req: errors.append("Unexpected PC asset request: " + req.url)
          if any(s in req.url for s in ("/tools/pc/", "/apps/unreal/", "/pc-ue/", "/out/pc/", "/pc-staging/", "/web-staging/", "/pc-native/", "/pc-export/")) else None)
    # Pages reuses an address for ten minutes, so a module without its content key can be older than the game.
    pg.on("request", lambda req: errors.append("Module without a content key: " + req.url)
          if req.url.startswith(base) and req.url.endswith(".js") and "/assets/" not in req.url else None)
    listen(pg, "console.error")
    t0 = time.time()
    trace(pg, "desktop", t0)
    hosted = os.environ.get("GITHUB_ACTIONS") == "true"
    if hosted:
        url += ("&" if "?" in url else "?") + "touch=0&lowspec=1"
    pg.goto(url, wait_until="domcontentloaded", timeout=20000)
    try:
        pg.wait_for_function("() => window.__game && document.getElementById('start').style.display === 'block'", timeout=60000)
    except Exception:
        print("Errors during startup:", errors[:10], file=sys.stderr)
        raise
    if hosted:
        assert pg.evaluate("() => __game.env.quality === 'low' && !__game.renderer.shadowMap.enabled && !document.body.classList.contains('mb-touch')"), "expected low desktop graphics"
    out["bootMs"] = int((time.time() - t0) * 1000)
    # The rotating story must leave real progress and diagnostics reachable.
    assert pg.evaluate("window.__game.renderer.getContext() instanceof WebGL2RenderingContext"), "missing WebGL2"
    assert pg.evaluate("""() => {
        const f = window.__game.THREE.ShaderChunk.fog_fragment;
        return f.includes("directionalLights") && f.includes("fgC,fogFactor") && f.includes("vFogDepth-55.");
    }"""), "sun scattering or near-city air missing in minified build"
    assert pg.evaluate("""() => {const g=window.__game, o=g.manifest.origin;
        return g.env.sun.real && Math.abs(g.env.sun.lat - (o.lat-g.st.pos.z/o.kz)) < 0.002 && g.worldFrames === 0;
    }"""), "first sky reflection missing spawn coordinates or world already running"
    before = pg.evaluate("window.__game.renderer.info.render.frame")
    pg.click("#ld-scene")
    assert pg.is_visible("#lmsg") and pg.inner_text("#lmsg").strip()
    pg.click("#ld-scene")
    assert not pg.is_visible("#lmsg") and pg.inner_text("#ld-scene").strip()
    assert pg.evaluate("window.__game.renderer.info.render.frame") == before, "3D world running behind start screen"
    # Smoke tests need real WebGL output, not a full-resolution benchmark.
    # Keep the CSS viewport and camera aspect; measure full resolution in perf.
    pg.evaluate("window.__game.renderer.setPixelRatio(0.25)")
    pg.click("#start")
    # Wait for observed world frames, including one with W held and another
    # after release. A wall-clock sleep cannot guarantee either on SwiftShader.
    pg.wait_for_function("() => window.__game.worldFrames >= 2 && getComputedStyle(document.getElementById('loading')).display === 'none'", timeout=100000) # the city opens when it is complete, after a minute at most: a machine without a graphics card needs about that
    out["samples"].append(pg.evaluate(probe))
    def expect_step(held):
        # On software WebGL, polling from the driver can miss a rendered
        # frame even if the game has already consumed the key. Observe it
        # in the page. The same 20 s includes arming the observer.
        tag = "[walk] held" if held else "[walk] released"
        with pg.expect_console_message(lambda m: m.type == "debug" and m.text == tag, timeout=20000):
            pg.evaluate("""([held, tag]) => {
              const first = window.__game.worldFrames;
              requestAnimationFrame(function check() {
                const g = window.__game;
                if (g.worldFrames > first && g.keys.has('KeyW') === held) console.debug(tag);
                else requestAnimationFrame(check);
              });
            }""", [held, tag])
        out["samples"].append(pg.evaluate(probe))
    pg.keyboard.down("KeyW")
    try:
        expect_step(True)
    finally:
        pg.keyboard.up("KeyW")
    expect_step(False)
    out["frames"] = pg.evaluate("window.__game.worldFrames")
    assert pg.evaluate("window.__game.renderer.info.render.frame") > before, "3D world failed to start"
    assert pg.evaluate("window.__game.worldFrames > 0"), "no City frame rendered"
    settle(pg)
    pg.close() # a second city on the same two cores would starve the phone
    # A phone starts the same build in Pyongyang, coming back by itself to the place
    # where the browser closed the last page.
    t1 = time.time()
    lat, lon = 39.0194, 125.7528
    phone = b.new_context(viewport={"width": 390, "height": 664}, device_scale_factor=0.5, has_touch=True, is_mobile=True, reduced_motion="reduce")
    m = phone.new_page()
    m.route("https://cdn.jsdelivr.net/**", lambda r: r.fulfill(status=200, body="", content_type="text/css"))
    m.on("pageerror", lambda e: errors.append("Pyongyang on a phone: " + str(e)))
    listen(m, "Pyongyang on a phone")
    trace(m, "phone", t1)
    # What a page leaves behind when the browser closes it without a word.
    m.add_init_script("""if (!sessionStorage.getItem('koop.run')) { const t = Date.now() - 5000;
      sessionStorage.setItem('koop.run', JSON.stringify({ t0: t - 60000, t, play: true, lat: %s, lon: %s })); }""" % (lat, lon))
    m.goto(sys.argv[1], wait_until="domcontentloaded", timeout=20000)
    try:
        m.wait_for_function("() => window.__game?.worldFrames >= 2 && getComputedStyle(document.getElementById('loading')).display === 'none'", timeout=120000)
    except Exception:
        print("Phone at", m.evaluate("() => [document.getElementById('lmsg')?.textContent, document.getElementById('ld-pct')?.textContent, document.getElementById('start')?.style.display, window.__game?.worldFrames]"), errors[:10], file=sys.stderr)
        raise
    got = m.evaluate("() => { const r = __koopRun(); return { lat: r.lat, lon: r.lon, play: r.play, lean: window.__koopLean, ends: JSON.parse(localStorage.getItem('koop.ends') || '[]').map(e => e.why) }; }")
    assert got["play"] and abs(got["lat"] - lat) < 0.01 and abs(got["lon"] - lon) < 0.01, "started somewhere else: " + str(got)
    assert got["ends"] == ["closed-by-browser"], str(got)
    assert got["lean"] == 1, "the city is not held in a smaller circle after the browser closed the page: " + str(got)
    out["phone"] = round(time.time() - t1, 1)
    settle(m)
    b.close()
print(json.dumps(out))
`;
const pyFile = path.join(os.tmpdir(), `boot-smoke-${process.pid}.py`);
fs.writeFileSync(pyFile, py);
const res = await new Promise(resolve => {
  const ch = spawn(python, [pyFile, url], { stdio: ['ignore', 'pipe', 'pipe'] });
  let so = '', se = '';
  ch.stdout.on('data', d => { so += d; }); ch.stderr.on('data', d => { se += d; if (process.env.BOOT_TRACE) process.stderr.write(d); });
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
console.log(`[PASS] boot smoke: boot ${r.bootMs} ms, ${r.frames} frames, W 입력 전후 좌표 유한 ${JSON.stringify(r.samples.at(-1).v)}, 콘솔 에러 0건, 평양 휴대폰 시작 ${r.phone} s`);
