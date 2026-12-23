// KO-OP: compares today's renderer with the new one on a real PC. Node 22 or newer, no packages.
// node duel.mjs [url] [plan]   plan: high,high,auto (each entry runs both renderers, in alternating order)
// Opens its own Chrome window with an empty temporary profile, so nobody's saved game or sign-in is touched.
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const [,, base = 'https://yj-yu.github.io/koreaworld-rpg/', plan = 'high,high,auto'] = process.argv, FLAGS = (process.env.FLAGS || '').split(' ').filter(Boolean);
const env = process.env, chrome = env.CHROME || [env.ProgramFiles, env['ProgramFiles(x86)'], env.LOCALAPPDATA].filter(Boolean).map(d => path.join(d, 'Google/Chrome/Application/chrome.exe')).find(f => fs.existsSync(f));
const sleep = ms => new Promise(r => setTimeout(r, ms)), out = [];
function first() {
  const R = requestAnimationFrame.bind(window), W = window.__W = { on: false, gaps: [], work: [], last: 0, t: -1 };
  window.requestAnimationFrame = f => R(t => {
    const a = performance.now();
    if (W.t !== t) { if (W.on) { if (W.last) W.gaps.push(t - W.last); W.work.push(0); } W.last = W.on ? t : 0; W.t = t; }
    try { f(t); } finally { if (W.on && W.work.length) W.work[W.work.length - 1] += performance.now() - a; }
  });
}
async function run(which, mode) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'koop-duel-')), port = 9300 + Math.floor(Math.random() * 500);
  const p = spawn(chrome, [`--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--window-position=0,0', '--window-size=1600,900', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-features=CalculateNativeWinOcclusion', ...FLAGS, 'about:blank'], { stdio: 'ignore' });
  let ws;
  try {
    let target;
    for (let i = 0; i < 60 && !target; i++) { await sleep(500); try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); } catch {} }
    if (!target) throw Error('Chrome did not answer');
    ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    let id = 0; const wait = new Map(), errors = [];
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { wait.get(m.id)?.(m); wait.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') errors.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 160)); };
    const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const js = async (f, ...a) => { const m = await send('Runtime.evaluate', { expression: `(${f})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true }), r = m.result; if (!r || r.exceptionDetails) throw Error((r?.exceptionDetails?.exception?.description || JSON.stringify(m)).slice(0, 300)); return r.result.value; };
    const until = async (f, s, what) => { for (const end = Date.now() + s * 1000; Date.now() < end; await sleep(500)) if (await js(f).catch(() => false)) return; throw Error('waited too long for ' + what); };
    await send('Runtime.enable'); await send('Page.enable');
    // The machine itself: a fixed loop and the frame rate of an empty page.
    const pc = () => js(async () => { const t = performance.now(); let s = 0; for (let i = 0; i < 3e7; i++) s += Math.sqrt(i); const loop = performance.now() - t, a = performance.now(); let n = 0; await new Promise(r => { const f = () => { n++; performance.now() - a < 1500 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }); return { loop: Math.round(loop + s * 0), emptyFps: Math.round(n / 1.5) }; });
    const before = await pc();
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `(${first})()` });
    const t0 = Date.now(), high = mode === 'high';
    await send('Page.navigate', { url: base + (which === 'new' ? 'webgpu.html?server=off&touch=0' + (high ? '&tier=high' : '') : '?gl=1&server=off&touch=0') });
    await until(() => { const s = document.getElementById('start'); return !!s && !s.disabled && !!window.__game?.st && getComputedStyle(s).display !== 'none'; }, 240, 'the start button');
    await js(() => document.getElementById('start').click());
    await until(() => __game.worldFrames > 2 && document.getElementById('loading')?.style.display === 'none', 240, 'the world');
    const load = (Date.now() - t0) / 1000;
    await js(high => {
      const G = __game;
      if (high) { G.env.sampleFps = null; try { G.frameGuard.sample = () => null; } catch {} G.env.setQuality('high'); setInterval(() => { if (G.env.quality !== 'high') { G.env.setQuality('high'); window.__fell = (window.__fell || 0) + 1; } }, 500); }
      G.safeTeleport(4358, 7544); window.__move = 0; let last = 0; const h = 343 * Math.PI / 180;
      const step = t => { const d = Math.min(.1, (t - last) / 1000); last = t; if (__move) { G.st.pos.x += Math.sin(h) * __move * d; G.st.pos.z -= Math.cos(h) * __move * d; } requestAnimationFrame(step); }; requestAnimationFrame(step);
    }, high);
    await sleep(45000);
    const part = async (speed, s) => { await js(v => { __move = v; __W.gaps = []; __W.work = []; __W.last = 0; __W.on = true; }, speed); await sleep(s * 1000); return js(() => { __W.on = false; __move = 0; const q = (l, p) => { const b = l.slice().sort((x, y) => x - y); return +(b[Math.min(b.length - 1, Math.floor(b.length * p))] || 0).toFixed(1); }, g = __W.gaps, sum = g.reduce((a, b) => a + b, 0); return { frames: g.length, fps: +(g.length * 1000 / sum).toFixed(1), median: q(g, .5), p99: q(g, .99), longest: q(g, 1), script: q(__W.work, .5) }; }); };
    const stand = await part(0, 12), move = await part(12, 15), stand2 = await part(0, 8);
    const info = await js(async () => {
      const G = __game, K = globalThis.__koopRenderer, r = K || G.renderer, c = document.getElementById('c') || r.domElement;
      let webgl = '', adapter = null; try { const g = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' }), e = g.getExtension('WEBGL_debug_renderer_info'); webgl = g.getParameter(e.UNMASKED_RENDERER_WEBGL); } catch {}
      try { const i = (await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })).info; adapter = [i.vendor, i.architecture, i.device, i.description].join(' '); } catch {}
      return { page: location.pathname, gpuBackend: K ? (K.backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL2 way') : 'WebGL', webgl, adapter, quality: G.env.quality, fell: window.__fell || 0, tier: K?.picture?.tier, scale: K ? K.picture?.scale : r.viewScale ?? 1, canvas: [c.width, c.height], dpr: devicePixelRatio, window: [innerWidth, innerHeight], trace: G.streamer?.uniforms?.uTrace?.value, heapMB: Math.round(performance.memory?.usedJSHeapSize / 1048576), build: (document.documentElement.outerHTML.match(/data-build="([^"]+)"/) || [])[1]?.slice(0, 24) };
    });
    const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }), name = `koop-${mode}-${out.length}-${which}.jpg`;
    if (shot.result?.data) fs.writeFileSync(path.join(process.cwd(), name), Buffer.from(shot.result.data, 'base64'));
    out.push({ which, mode, load, before, stand, move, stand2, ...info, errors: errors.slice(0, 3), shot: name });
    await send('Browser.close');
  } catch (e) { out.push({ which, mode, failed: e.message }); } finally {
    try { ws?.close(); } catch {} await sleep(1500); if (p.exitCode === null) p.kill(); await sleep(1500);
    try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch {}
  }
  console.log(JSON.stringify(out.at(-1)));
}
if (!chrome) { console.log('Chrome was not found, set CHROME'); process.exit(1); }
console.log(JSON.stringify({ cpu: os.cpus()[0]?.model, threads: os.cpus().length, memoryGB: Math.round(os.totalmem() / 2 ** 30) }));
let i = 0; for (const mode of plan.split(',')) for (const which of i++ % 2 ? ['new', 'now'] : ['now', 'new']) await run(which, mode);
fs.writeFileSync('koop-duel.json', JSON.stringify(out, null, 1));
