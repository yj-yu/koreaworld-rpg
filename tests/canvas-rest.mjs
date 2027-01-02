// public/lib/canvas-rest.js with the real three: a canvas leaves memory after its upload, and the same pixels return
// after a lost graphics context, for a copy that shares the picture, and when the module draws again.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
const { restCanvas } = await import('../public/lib/canvas-rest.js');
const bare = { image: { width: 1, height: 1 } }; assert.equal(restCanvas(bare), bare); assert.equal(restCanvas(null), null); // no canvas in node

const chrome = [process.env.CHROMIUM_PATH, '/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find(p => p && existsSync(p));
let chromium; try { ({ chromium } = await import('playwright')); } catch {}
if (!chrome || !chromium) { console.log('[SKIP] canvas rest: no browser'); process.exit(0); }
const server = createServer((q, r) => {
  if (q.url === '/') return r.end('<!doctype html>');
  if (q.url === '/fallback.js') {
    r.setHeader('content-type', 'text/javascript');
    return r.end(readFileSync('public/lib/canvas-rest.js', 'utf8').replace('./canvas-encode.js', './bad.js'));
  }
  if (q.url === '/bad.js') { r.setHeader('content-type', 'text/javascript'); return r.end('onmessage = () => postMessage(null)'); }
  if (!q.url.endsWith('.js')) return r.writeHead(404).end();
  r.setHeader('content-type', 'text/javascript');
  r.end(readFileSync(['/canvas-rest.js', '/canvas-encode.js', '/strip-upload.js', '/lib/strip-upload.js'].includes(q.url) ? 'public/lib/' + q.url.split('/').pop() : 'node_modules/three/build' + q.url)); // the game page finds lib/strip-upload.js beside it
}).listen(0);
const browser = await chromium.launch({ executablePath: chrome, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
try {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const out = await page.evaluate(async () => {
    let workers = 0, stopped = 0, hideDuring = false;
    const hide = hidden => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    hide(false);
    window.Worker = class extends Worker {
      constructor(...args) { super(...args); workers++; }
      terminate() { stopped++; super.terminate(); }
      postMessage(...args) {
        super.postMessage(...args);
        if (hideDuring) { hide(true); res.during = stopped; }
      }
    };
    const T = await import('/three.module.js'), M = await import('/canvas-rest.js');
    const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true, premultipliedAlpha: false }), gl = renderer.getContext(); renderer.setSize(64, 64, false); renderer.setClearColor(0, 0);
    const cv = Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
    const paint = hue => { const c = cv.getContext('2d'); c.clearRect(0, 0, 64, 64); for (let i = 0; i < 8; i++) { c.fillStyle = `hsla(${hue + i * 40},80%,50%,${(i + 1) / 8})`; c.fillRect(i * 8, i * 3, 9, 40); } };
    paint(0);
    const plain = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }); plain.getContext('2d').drawImage(cv, 0, 0);
    let direct = 0;
    const toBlob = cv.toBlob;
    cv.toBlob = function (...args) { direct++; return toBlob.apply(this, args); };
    const map = M.restCanvas(new T.CanvasTexture(cv), { after: 60, renderer: () => renderer }), camera = new T.OrthographicCamera(-1, 1, 1, -1, -1, 1);
    const view = m => { const s = new T.Scene(); s.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map: m, transparent: true, blending: T.NoBlending }))); return s; };
    const shot = s => { renderer.render(s, camera); const d = new Uint8Array(64 * 64 * 4); gl.readPixels(0, 0, 64, 64, gl.RGBA, gl.UNSIGNED_BYTE, d); return d.join(); };
    const until = async f => { const t = performance.now(); while (!f()) { if (performance.now() - t > 8000) return false; await new Promise(r => setTimeout(r, 15)); } return true; };
    const want = shot(view(new T.CanvasTexture(plain))), scene = view(map), res = {};
    const rests = () => until(() => cv.width === 1);
    res.unseen = await rests(); // never drawn, still sent once and released
    res.same = shot(scene) === want; res.stays = cv.width === 1;
    const copy = map.clone(); copy.needsUpdate = true; const second = view(copy);
    res.copy = await until(() => shot(second) === want) && await rests();
    const ext = gl.getExtension('WEBGL_lose_context');
    ext.loseContext(); await new Promise(r => setTimeout(r, 200)); ext.restoreContext(); await until(() => !gl.isContextLost());
    await new Promise(r => setTimeout(r, 50));
    res.back = await until(() => shot(scene) === want) && await rests() && shot(scene) === want;
    M.redraw(map); res.size = cv.width; paint(120); map.needsUpdate = true; plain.getContext('2d').clearRect(0, 0, 64, 64); plain.getContext('2d').drawImage(cv, 0, 0);
    const next = shot(view(new T.CanvasTexture(plain)));
    res.redrawn = shot(scene) === next && next !== want && await rests() && shot(scene) === next;
    map.needsUpdate = true; res.latest = await until(() => shot(scene) === next) && await rests() && shot(scene) === next; // the new file, not the first
    res.reused = workers;
    hide(true); res.hidden = stopped;
    hide(false); hideDuring = true;
    M.redraw(map); paint(120); map.needsUpdate = true;
    res.resumed = await rests() && shot(scene) === next;
    res.after = [workers, stopped];
    hideDuring = false; hide(false);
    res.direct = direct;
    // Drop one reply during a busy frame. Neither the retried texture nor the next picture
    // should read back a GPU canvas on the main thread. Speed up only the missing reply.
    let drop = 1, interrupted;
    const schedule = window.setTimeout;
    window.setTimeout = (fn, ms, ...args) => schedule(fn, drop && ms === 10000 ? 5 : ms, ...args);
    window.Worker = class extends Worker {
      postMessage(...args) {
        if (drop) { drop--; args[0].close(); if (!drop) interrupted?.(); return; }
        super.postMessage(...args);
      }
    };
    const restore = async () => {
      M.redraw(map); paint(120); map.needsUpdate = true;
      if (!await rests()) return false;
      map.needsUpdate = true;
      return await until(() => shot(scene) === next) && await rests();
    };
    res.retry = await restore() && await restore();
    res.recovered = [workers, stopped, direct];
    // A persistent hang still saves this picture, without disabling the next worker.
    drop = 2;
    res.bounded = await restore() && await restore();
    res.next = [workers, stopped, direct];
    // The second missing reply can race with a new sign or a discarded one.
    // Neither should ever start a fallback readback of the old texture.
    drop = 2;
    interrupted = () => { M.redraw(map); paint(120); map.needsUpdate = true; };
    M.redraw(map); paint(0); map.needsUpdate = true;
    res.changed = await rests() && shot(scene) === next;
    res.redrawDirect = direct;
    drop = 2;
    interrupted = () => map.dispose();
    M.redraw(map); paint(0); map.needsUpdate = true;
    const ends = stopped;
    res.disposed = await until(() => stopped === ends + 2);
    res.disposeDirect = direct;
    window.setTimeout = schedule;
    // A worker that cannot read back an image must release the slot and leave the same fallback file.
    const F = await import('/fallback.js');
    const fallback = F.restCanvas(new T.CanvasTexture(plain), { after: 60, renderer: () => renderer });
    res.fallback = await until(() => plain.width === 1) && shot(view(fallback)) === next;
    return res;
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(out, { unseen: true, same: true, stays: true, copy: true, back: true, size: 64, redrawn: true, latest: true, reused: 1, hidden: 1, during: 1, resumed: true, after: [2, 2], direct: 0, retry: true, recovered: [4, 3, 0], bounded: true, next: [6, 5, 1], changed: true, redrawDirect: 1, disposed: true, disposeDirect: 1, fallback: true });
  console.log('canvas rest ok');
} finally { await browser.close(); server.close(); }
