// Paired A/B speed check in the cloud, no real device needed.
// One headless page at a real place; the state is switched between A and B every few seconds and the samples are
// pooled, so drift of the machine falls on both sides alike. Draw calls are counted but not rasterised (a software
// GPU would swamp the numbers), so this measures the main thread: simulation plus the renderer's work per draw.
// Every time is also given in units of a fixed reference loop run in the same page, which makes runs on different
// machines comparable. GPU time can't be measured here: see the end of this comment.
//
//   npm run build && node scripts/perf-ab.mjs --a "__koopBlocks.enabled=true" --b "__koopBlocks.enabled=false"
//   node scripts/perf-ab.mjs                      (no --a/--b: one state, a plain reading)
// --bench: stop the game loop and time renderer.render back to back, switching A and B every 20 renders. Far less
//          noise than whole frames (render CPU only; the picture stands still, so traffic and people do not count).
//          A switch that rebuilds things on change needs --warm-renders 20 or more, or the rebuild is timed too.
// Options: --phone (touch, low spec, 844x390 at 2x), --run (hold forward and sprint), --at lat,lon
//          --rounds 8 --secs 3 --warm 1 (seconds per side, warm-up after each switch), --query "people=1" (more URL)
//          --json file (write the result), DIST=folder (another build)
// Output per side: median and p95 of main-thread ms per frame (the game's own G.workLast), renderer.render ms,
// traffic.update and npc.update ms, draw calls, triangles, GPU MB (buffers + textures counted at the WebGL calls).
// Not answerable here, needs a real device: GPU time (fill, overdraw, shader cost, post effects, shadow map size),
// driver stalls, thermal throttling, real phone memory kill points, and the frame rhythm of a real display.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { launch } from '../tests/helpers/webgpu-browser.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const flag = k => process.argv.includes('--' + k);
const A = arg('a'), B = arg('b'), PHONE = flag('phone'), RUN = flag('run'), BENCH = flag('bench');
const AT = (arg('at', '37.4985,127.0274')).split(',').map(Number);
const ROUNDS = +arg('rounds', A ? 8 : 1), SECS = +arg('secs', A ? 3 : 10), WARM = +arg('warm', 1);

const GL = `(() => {
  const P = WebGL2RenderingContext.prototype, buf = new Map(), tex = new Map(), at = new Map();
  const bpp = f => ({6407: 3, 6409: 1, 6410: 2, 6406: 1, 6403: 1, 33319: 2, 32849: 3, 34842: 8, 34836: 16, 33326: 4, 33328: 8, 33325: 2, 33327: 4,
    33321: 1, 33323: 2, 33322: 2, 33330: 1, 33336: 2, 33339: 4, 33340: 8, 36756: 1, 36214: 4, 36208: 16, 33189: 2, 36194: 2, 37808: 1, 37840: 1}[f] || 4);
  let unit = 33984;
  const wrap = (k, f) => { const o = P[k]; P[k] = function (...a) { f.call(this, ...a); return o.apply(this, a); }; };
  wrap('bindBuffer', (t, x) => at.set(t, x));
  wrap('bufferData', (t, d) => { const x = at.get(t); if (x) buf.set(x, typeof d === 'number' ? d : d?.byteLength || 0); });
  wrap('deleteBuffer', x => buf.delete(x));
  wrap('activeTexture', u => { unit = u; });
  wrap('bindTexture', (t, x) => at.set(unit + ':' + t, x));
  const cur = t => at.get(unit + ':' + t), lv = (o, k, n) => { if (o) { const m = tex.get(o) || {}; m[k] = n; tex.set(o, m); } };
  wrap('texImage2D', (...a) => { const s = a.length >= 8 ? [a[3], a[4]] : [a[5].width || a[5].videoWidth || 0, a[5].height || a[5].videoHeight || 0]; lv(cur(a[0]), a[0] + ':' + a[1], s[0] * s[1] * bpp(a[2])); });
  wrap('texImage3D', (...a) => lv(cur(a[0]), 'l' + a[1], a[3] * a[4] * a[5] * bpp(a[2])));
  wrap('compressedTexImage2D', (...a) => lv(cur(a[0]), a[0] + ':' + a[1], typeof a[6] === 'number' ? a[6] : a[6]?.byteLength || 0));
  const storage = (t, n, f, w, h, d = 1) => { let s = 0; for (let i = 0; i < n; i++) { s += w * h * d * bpp(f); w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); } lv(cur(t), 's', s * (t === 34067 ? 6 : 1)); };
  wrap('texStorage2D', storage); wrap('texStorage3D', storage);
  wrap('deleteTexture', x => tex.delete(x));
  window.__glBytes = () => { let b = 0, t = 0; for (const v of buf.values()) b += v; for (const m of tex.values()) for (const k in m) t += m[k]; return [b, t]; };
  // Draws inside an occlusion query stay real. Without them the texture encoder (lib/tex-pack.js) sees no pixels and reads every score back, which stalls.
  let query = false;
  wrap('beginQuery', () => { query = true; }); wrap('endQuery', () => { query = false; });
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const real = P[k]; P[k] = function (...a) { if (query) real.apply(this, a); }; }
  const ext = P.getExtension;
  P.getExtension = function (n) { const e = ext.call(this, n); if (n === 'WEBGL_multi_draw' && e) for (const k of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL', 'multiDrawElementsInstancedWEBGL', 'multiDrawArraysInstancedWEBGL']) e[k] = () => {}; return e; };
  Math.random = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);
})()`;

const root = path.resolve(process.env.DIST || 'dist');
if (!fs.existsSync(path.join(root, 'index.html'))) { console.error(`no build in ${root}: run npm run build first`); process.exit(2); }
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.webp': 'image/webp', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (file.endsWith(path.sep)) file += 'index.html';
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return void res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await launch();
const view = PHONE ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 960, height: 540 } };
const page = await browser.newPage(view);
const errors = [];
page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
await page.route(/cdn\.jsdelivr\.net/, r => r.fulfill({ status: 200, body: '', contentType: 'text/css' }));
await page.addInitScript(GL);
if (!PHONE) await page.addInitScript(() => { try { localStorage.setItem('seoulworld.ui.v1', JSON.stringify({ q: 'high' })); } catch {} });
const q = `${PHONE ? 'touch=1&lowspec=1' : 'touch=0'}&${arg('query', '')}`;
await page.goto(`${base}?server=off&lang=en&${q}&lat=${AT[0]}&lon=${AT[1]}`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game && getComputedStyle(document.getElementById('start')).display !== 'none', null, { timeout: 180e3 });
await page.click('#start');
await page.evaluate(async () => {
  const g = window.__game, delay = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 600 && !(g.worldFrames > 2); i++) await delay(100);
  if (g.frameGuard) g.frameGuard.sample = () => null; // the guard would change the picture between sides
  const idle = s => s && s.inFlight === 0 && s.queued === 0 && s.commitQueueLen === 0 && s.near >= 4;
  for (let i = 0, ok = 0; i < 300 && ok < 3; i++) { await delay(200); ok = idle(g.streamer.stats()) ? ok + 1 : 0; }
  // Per-frame sums by part. traffic and npc are getters on __game: wrap the objects they return.
  const S = window.__ab = { on: false, frames: [], cur: null };
  const timed = (o, k, name) => { const f = o?.[k]; if (typeof f !== 'function' || f.__ab) return; o[k] = function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { if (S.cur) S.cur[name] += performance.now() - t; } }; o[k].__ab = 1; };
  timed(g.renderer, 'render', 'render');
  const rewrap = () => { timed(g.traffic, 'update', 'traffic'); timed(g.npc, 'update', 'npc'); };
  rewrap(); setInterval(rewrap, 1000);
  const tick = () => {
    requestAnimationFrame(tick);
    if (S.cur && S.on) { S.cur.work = g.workLast; S.frames.push(S.cur); }
    S.cur = { render: 0, traffic: 0, npc: 0, work: 0 };
  };
  requestAnimationFrame(tick);
});
if (RUN) { await page.keyboard.down('Shift'); await page.keyboard.down('KeyW'); }

if (BENCH) {
  const r = await page.evaluate(async ([A, B, rounds, WR]) => {
    const g = window.__game, run = e => e && (0, eval)(e), R = [], ref = [];
    window.__loopHook = () => {};
    await new Promise(r => setTimeout(r, 300));
    const time = n => { const t = []; for (let i = 0; i < n; i++) { const a = performance.now(); g.renderer.render(g.scene, g.camera); t.push(performance.now() - a); } t.sort((x, y) => x - y); return t[n >> 1]; };
    const loop = () => { const t = performance.now(); let s = 0; for (let i = 1; i < 2e6; i++) s += Math.sqrt(i); window.__abRef = s; return performance.now() - t; };
    const info = () => { const i = g.renderer.info.render, [b, t] = window.__glBytes(); return [i.calls, i.triangles, (b + t) / 1048576]; };
    let cA, cB;
    for (let i = 0; i < rounds; i++) {
      const order = i % 2 ? ['B', 'A'] : ['A', 'B'], m = {};
      for (const k of order) { run(k === 'A' ? A : B); time(WR); m[k] = time(20); if (k === 'A') cA = info(); else cB = info(); }
      ref.push(loop()); R.push([m.A, m.B]);
    }
    window.__loopHook = null;
    return { R, ref, cA, cB };
  }, [A || '', B || '', Math.max(ROUNDS, 12), +arg('warm-renders', 3)]);
  await browser.close(); server.close();
  const med = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
  const a = r.R.map(x => x[0]), b = r.R.map(x => x[1]), d = r.R.map(x => x[1] - x[0]), refMs = med(r.ref);
  const q = s => { const t = [...s].sort((x, y) => x - y); return `${t[Math.floor(t.length * .25)].toFixed(2)} to ${t[Math.floor(t.length * .75)].toFixed(2)}`; };
  console.log(`[perf-ab bench] ${PHONE ? 'phone' : 'desktop'}, ${AT.join(',')}, ${r.R.length} rounds of 20 renders, reference loop ${refMs.toFixed(1)} ms`);
  console.log(`[perf-ab bench] A${A ? ' (' + A + ')' : ''}: render ${med(a).toFixed(2)} ms (${(med(a) / refMs).toFixed(3)} ref), draws ${r.cA[0]}, triangles ${(r.cA[1] / 1e6).toFixed(2)} M, GPU ${r.cA[2].toFixed(1)} MB`);
  if (B) console.log(`[perf-ab bench] B (${B}): render ${med(b).toFixed(2)} ms (${(med(b) / refMs).toFixed(3)} ref), draws ${r.cB[0]}, triangles ${(r.cB[1] / 1e6).toFixed(2)} M, GPU ${r.cB[2].toFixed(1)} MB`);
  if (B) console.log(`[perf-ab bench] B minus A per round: median ${med(d).toFixed(2)} ms, middle half ${q(d)}`);
  if (errors.length) console.log('[perf-ab] page errors:', errors.slice(0, 5).join(' | '));
  if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify({ place: AT, phone: PHONE, A, B, refMs, ...r }, null, 1));
  process.exit(0);
}
const ref = () => page.evaluate(() => { const t = performance.now(); let s = 0; for (let i = 1; i < 2e6; i++) s += Math.sqrt(i); window.__abRef = s; return performance.now() - t; });
const sides = { A: [], B: [] }, refs = [], counts = {};
const apply = async (side, expr) => {
  if (expr) await page.evaluate(e => { (0, eval)(e); }, expr);
  await page.waitForTimeout(WARM * 1e3);
  const c = await page.evaluate(() => { const g = window.__game, i = g.renderer.info.render, [b, t] = window.__glBytes(); return { draws: i.calls, tris: i.triangles, gpuMB: (b + t) / 1048576 }; });
  (counts[side] ||= []).push(c);
};
for (let r = 0; r < ROUNDS; r++) {
  for (const [side, expr] of (r % 2 ? [['B', B], ['A', A]] : [['A', A], ['B', B]])) {
    if (side === 'B' && !B) continue;
    await apply(side, expr);
    refs.push(await ref());
    await page.evaluate(() => { window.__ab.frames = []; window.__ab.on = true; });
    await page.waitForTimeout(SECS * 1e3);
    sides[side].push(...await page.evaluate(() => { window.__ab.on = false; return window.__ab.frames; }));
  }
}
if (RUN) { await page.keyboard.up('KeyW'); await page.keyboard.up('Shift'); }
const quality = await page.evaluate(() => [window.__game.env?.quality, window.__game.renderer.getPixelRatio()]);
await browser.close(); server.close();

const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };
const med = a => pct(a, .5), refMs = med(refs);
const sum = side => {
  const f = sides[side], c = counts[side] || [];
  if (!f.length) return null;
  const k = n => ({ med: +med(f.map(x => x[n])).toFixed(2), p95: +pct(f.map(x => x[n]), .95).toFixed(2), mean: +(f.reduce((s, x) => s + x[n], 0) / f.length).toFixed(2) });
  return { frames: f.length, work: k('work'), render: k('render'), traffic: k('traffic'), npc: k('npc'),
    draws: med(c.map(x => x.draws)), trisM: +(med(c.map(x => x.tris)) / 1e6).toFixed(2), gpuMB: +med(c.map(x => x.gpuMB)).toFixed(1) };
};
const out = { place: AT, phone: PHONE, run: RUN, quality: quality[0], dpr: quality[1], refMs: +refMs.toFixed(1), A: { expr: A || null, ...sum('A') }, B: B ? { expr: B, ...sum('B') } : null, errors };
const line = (n, s) => s && console.log(`[perf-ab] ${n}${s.expr ? ' (' + s.expr + ')' : ''}: ${s.frames} frames, main thread ${s.work.med} ms median / ${s.work.p95} p95 (${(s.work.med / refMs).toFixed(3)} ref), render ${s.render.mean} ms mean, traffic ${s.traffic.mean}, npc ${s.npc.mean}, draws ${s.draws}, triangles ${s.trisM} M, GPU ${s.gpuMB} MB`);
console.log(`[perf-ab] ${PHONE ? 'phone' : 'desktop'} ${quality[0]} dpr ${quality[1]}, ${AT.join(',')}${RUN ? ', running' : ', standing'}, reference loop ${refMs.toFixed(1)} ms`);
line('A', out.A); line('B', out.B);
if (out.B) {
  const d = (k, s = 'mean') => (out.B[k][s] - out.A[k][s]).toFixed(2);
  console.log(`[perf-ab] B minus A: main thread ${d('work', 'med')} ms median, render ${d('render')}, traffic ${d('traffic')}, npc ${d('npc')}, draws ${out.B.draws - out.A.draws}, GPU ${(out.B.gpuMB - out.A.gpuMB).toFixed(1)} MB`);
}
if (errors.length) console.log('[perf-ab] page errors:', errors.slice(0, 5).join(' | '));
if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify(out, null, 1));
process.exit(0);
