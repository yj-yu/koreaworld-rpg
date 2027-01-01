// Buffers that a fast flight leaves for the browser's clean up, on phone settings, over Gangnam and over Pyongyang.
// A phone closes the tab when memory runs out, and what waits for the clean up counts in full until then: on 2026-12-26 a flight over
// Pyongyang closed an iPhone's tab after 24 to 52 s, with 250 MB of such buffers (models made again at every change of level, shapes
// read back from disk when disposed), and 70 MB over Seoul (road arrays of replaced tiles).
// The count does not depend on when the browser cleans up: every buffer of 32 KB or more made during the flight is followed until
// it is gone, and it counts if the game had not emptied it by then. Buffers still in use at the end do not count.
// Needs a build: npm run build && node tests/flight-waste.mjs (DIST=folder to use another build)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { launch } from './helpers/webgpu-browser.mjs';

// MiB waiting per actual streamer commit in 20 s. Initial work weighs more on
// slow runs, so run this test alone and reject undersized samples.
// The sea map and terrain fixes brought Pyongyang below 0.8 in the isolated run.
const LIMIT = { Gangnam: +(process.env.LIMIT_SEOUL || 1.8), Pyongyang: +(process.env.LIMIT_NORTH || 0.8) };
const PLACES = { Gangnam: [37.4979, 127.0276], Pyongyang: [39.0194, 125.7526] };
const SECS = 20;

const root = path.resolve(process.env.DIST || 'dist');
assert.ok(fs.existsSync(path.join(root, 'index.html')), `no build in ${root}: run npm run build first`);
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.webp': 'image/webp', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (file.endsWith(path.sep)) file += 'index.html';
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return void res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));

// Nothing here looks at the picture: the drawing calls are counted away. Every way the page can get a buffer is watched.
const SETUP = `(() => {
  const P = WebGL2RenderingContext.prototype, none = () => {};
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) P[k] = none;
  const ext = P.getExtension;
  P.getExtension = function (n) { const e = ext.call(this, n); if (n === 'WEBGL_multi_draw' && e) for (const k of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL', 'multiDrawElementsInstancedWEBGL', 'multiDrawArraysInstancedWEBGL']) e[k] = none; return e; };
  Math.random = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);
  const LEAST = 32768, recs = new WeakMap();
  let on = null; // the flight being counted: { made, lost, by }
  // A buffer that is cleaned up without having been emptied by the game waited for that clean up: it counts, whenever that happens.
  const reg = new FinalizationRegistry(r => { if (!r.done) { r.of.lost += r.n; r.of.by.set(r.label, (r.of.by.get(r.label) || 0) + r.n); } });
  const where = () => (new Error().stack || '').split('\\n').slice(3, 6).map(x => x.trim().replace(/^at /, '').replace(/https?:\\/\\/[^/]+\\//, '').replace(/\\?[^:]*/, '').replace(/-[\\w-]{8}\\.js/, '.js').replace(/:\\d+\\)?$/, '')).join(' < ');
  const note = (b, label) => { if (!on || !(b instanceof ArrayBuffer) || b.byteLength < LEAST || recs.has(b)) return; const r = { n: b.byteLength, label, done: false, of: on }; recs.set(b, r); reg.register(b, r); on.made += r.n; };
  const walk = (v, label, d) => { if (!on || !v || typeof v !== 'object' || d > 9) return; if (v instanceof ArrayBuffer) return note(v, label); if (ArrayBuffer.isView(v)) return note(v.buffer, label); if (Array.isArray(v)) { for (const x of v) walk(x, label, d + 1); return; } if (v instanceof Map) { for (const x of v.values()) walk(x, label, d + 1); return; } for (const k in v) walk(v[k], label + '.' + (/^\\d+$|_/.test(k) && k.length > 3 ? '#' : k), d + 1); };
  const W = window.Worker; window.Worker = class extends W { constructor(u, o) { super(u, o); const name = String(u).split('/').pop().split('?')[0].replace(/-[\\w-]{8}\\.js/, ''); this.addEventListener('message', e => walk(e.data, 'worker ' + name, 0)); } };
  const ab = Response.prototype.arrayBuffer; Response.prototype.arrayBuffer = function () { const u = (this.url || '').split('?')[0].split('/').slice(-2).join('/').replace(/[-\\d_]+/g, '#'); return ab.call(this).then(b => { note(b, 'file ' + u); return b; }); };
  const ba = Blob.prototype.arrayBuffer; Blob.prototype.arrayBuffer = function () { const s = on && where(); return ba.call(this).then(b => { note(b, 'Blob.arrayBuffer ' + s); return b; }); };
  for (const n of ['Float32Array', 'Uint8Array', 'Uint16Array', 'Uint32Array', 'Int16Array', 'Int32Array', 'Float64Array', 'Int8Array', 'Uint8ClampedArray']) {
    const T = window[n];
    window[n] = new Proxy(T, { construct(t, a, nt) { const r = Reflect.construct(t, a, nt === window[n] ? t : nt); if (on && r.byteLength >= LEAST && !(a[0] instanceof ArrayBuffer)) note(r.buffer, 'new ' + n + ' ' + where()); return r; } });
    Object.defineProperty(T.prototype, 'constructor', { value: window[n], writable: true, configurable: true }); // slice() and new x.constructor() count too
  }
  { const A = window.ArrayBuffer, P = A.prototype; window.ArrayBuffer = new Proxy(A, { construct(t, a, nt) { const r = Reflect.construct(t, a, nt === window.ArrayBuffer ? t : nt); if (on) note(r, 'new ArrayBuffer ' + where()); return r; } });
    const sl = P.slice; P.slice = function (...a) { const r = sl.apply(this, a); if (on) note(r, 'ArrayBuffer.slice ' + where()); return r; };
    // Emptied by the game (src/spent.js): it left memory at that moment and does not count. Handed to a worker: it left the page too.
    const tr = P.transfer; if (tr) P.transfer = function (...a) { const r = recs.get(this); if (r) r.done = true; return tr.apply(this, a); };
    const post = W.prototype.postMessage; W.prototype.postMessage = function (m, list) { for (const b of Array.isArray(list) ? list : list?.transfer || []) { const r = recs.get(b); if (r) r.done = true; } return post.call(this, m, list); }; }
  window.__count = () => { on = { made: 0, lost: 0, by: new Map() }; return on; };
  window.__stop = () => { const was = on; on = null; window.__was = was; };
  window.__waited = () => { const w = window.__was; return { made: w.made / 1048576, lost: w.lost / 1048576, top: [...w.by].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => (v / 1048576).toFixed(1) + ' MB ' + k) }; };
})()`;

const browser = await launch(), t0 = Date.now(), errors = [], rows = [];
const say = m => process.env.VERBOSE && console.log(`  ${((Date.now() - t0) / 1e3).toFixed(0)} s ${m}`);
try {
  // A page of its own for each place, opened there: the same start as a player who comes back to where the tab was closed.
  for (const [name, [lat, lon]] of Object.entries(PLACES)) {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    page.on('pageerror', e => errors.push(name + ': ' + String(e).slice(0, 200)));
    await page.route(/cdn\.jsdelivr\.net/, r => r.fulfill({ status: 200, body: '', contentType: 'text/css' }));
    await page.addInitScript(SETUP);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('HeapProfiler.enable');
    const wait = ms => page.waitForTimeout(ms);
    const settle = async () => {
      for (let i = 0, calm = 0; i < 200 && calm < 4; i++) {
        await wait(300);
        calm = await page.evaluate(() => { const s = __game.streamer.stats(); return !s.inFlight && !s.queued && !s.commitQueueLen; }) ? calm + 1 : 0;
      }
      await wait(5000);
    };
    await page.goto(`http://127.0.0.1:${server.address().port}/?server=off&lang=en&touch=1&lowspec=1&lat=${lat}&lon=${lon}`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__game && getComputedStyle(document.getElementById('start')).display !== 'none', null, { timeout: 120e3 });
    await page.click('#start', { timeout: 120e3 });
    await wait(4000);
    await page.evaluate(() => { if (__game.frameGuard) __game.frameGuard.sample = () => null; });
    await settle(); say(name + ' settled');
    const tiles0 = await page.evaluate(() => {
      const g = __game;
      g.setMode('fly'); g.st.camPitch = 0; g.st.camYaw = 0; g.st.pos.y = g.heightAt(g.st.pos.x, g.st.pos.z) + 210;
      g.keys.add('KeyW'); g.keys.add('ShiftLeft');
      window.__alt = setInterval(() => { const want = g.heightAt(g.st.pos.x, g.st.pos.z) + 210; if (Math.abs(g.st.pos.y - want) > 60) g.st.pos.y = want; }, 500);
      window.__count();
      return g.streamer.committedCount;
    });
    await wait(SECS * 1000);
    const tiles = await page.evaluate(() => { window.__stop(); const g = __game; g.keys.delete('KeyW'); g.keys.delete('ShiftLeft'); clearInterval(window.__alt); return g.streamer.committedCount; });
    say(name + ' flown');
    // What the flight dropped is cleaned up now (the tiles behind the player are let go within seconds), and counted as it goes
    await settle();
    for (let i = 0; i < 4; i++) { await cdp.send('HeapProfiler.collectGarbage'); await wait(1000); }
    rows.push({ name, tiles: tiles - tiles0, ...await page.evaluate(() => window.__waited()) });
    await page.close();
  }
} finally { await browser.close(); server.close(); }

const fail = [];
for (const r of rows) {
  const each = r.tiles > 0 ? r.lost / r.tiles : Infinity;
  console.log(`[flight-waste] ${r.name}: ${r.lost.toFixed(0)} MB waited for the clean up after ${SECS} s of flight (${r.tiles} tiles, ${each.toFixed(2)} MB a tile, limit ${LIMIT[r.name]}); ${r.made.toFixed(0)} MB of buffers made`);
  for (const t of r.top) console.log('   ' + t.slice(0, 230));
  if (r.tiles < 20) fail.push(`${r.name}: only ${r.tiles} tiles came in ${SECS} s, the flight did not run`);
  if (each > LIMIT[r.name]) fail.push(`${r.name}: ${each.toFixed(2)} MB a tile waits for the clean up, at most ${LIMIT[r.name]}`);
}
if (errors.length) fail.push('page errors: ' + errors.join(' | '));
console.log(`[flight-waste] ${((Date.now() - t0) / 1e3).toFixed(0)} s`);
assert.deepEqual(fail, [], 'a flight leaves buffers for the browser to clean up: empty them where they are dropped (src/spent.js, __koopRest.discard)');
