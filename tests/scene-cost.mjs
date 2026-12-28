// Gangnam draw and memory checks plus a low-quality phone triangle budget at fixed locations.
// A PR that adds to any of them past its ceiling fails here and does not board the merge train. When a change saves,
// lower the ceiling in the same PR. Budgets are in CLAUDE.md section 4; the ceilings sit just above what main gives
// (memory with 20 to 35 MB to spare: how many pictures are up by then differs from machine to machine).
// GPU memory is counted at the WebGL calls (every live buffer and texture, all mip levels, bytes per texel by format):
// renderer.info.memory counts objects, not bytes. iOS reloads the page when memory runs out.
// Draw calls are counted but not rasterised: nothing here looks at the picture, and a software GPU would need minutes.
// Needs a build: npm run build && node tests/scene-cost.mjs (DIST=folder to use another build)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { survey } from '../public/palaces/survey.js';
import { launch } from './helpers/webgpu-browser.mjs';
import { phoneLimit, phoneTarget, sceneStats, sweep, views } from './helpers/scene-triangles.mjs';

// Only the measured heritage models are exempt, never an entire area or landmark group.
const names = [
  ...survey.map(s => 'survey-' + s.id),
  ...fs.readdirSync('public/models/khs').filter(f => f.endsWith('.glb')).map(f => 'khs-' + f.slice(0, -4))
];

// [draws (largest of the four views), triangles in millions (largest), the same in the rare frame that draws every
// shadow anew, GPU MB (buffers + textures)]
// The desktop memory with the realistic people is about 885 MB (782 without them, budget 1500), on phones 340 (304 without them, budget 400). On an M5 Pro Mac the
// graphics time of the whole page was the same with both kinds of people (about 19 to 23 ms at 1620x1362).
const CEIL = {
  phone: { draws: 100, gpuMB: 385 },
  desktop: { draws: 150, tris: 1.75, anew: 3.1, gpuMB: 930 },
};
const AT = [37.4985, 127.0274], HEADINGS = [0, 90, 180, 270];

// Ordinary PRs reuse the Gangnam view. Pay for the wider tour once per merge group.
const sites = [['Gangnam', ...AT, 1.7, 0, 60]];
if (process.env.GITHUB_EVENT_NAME !== 'pull_request') sites.push(
  ['Gwanak', 37.449, 126.964, 18, -12, 68],
  ['Yeouido', 37.5259, 126.9252, 4, 8, 65],
  ['Seoul Station', 37.55476, 126.97225, 5, 6, 65],
  ['Gyeongbokgung', 37.5796, 126.977, 1.7, 0, 65],
  ['Gyeongbokgung south', 37.5779, 126.977, 1.7, 0, 65, 'khs-geunjeongjeon'],
);

const GL_BYTES = `(() => {
  const P = WebGL2RenderingContext.prototype, buf = new Map(), tex = new Map(), at = new Map();
  const bpp = f => ({6407: 3, 6409: 1, 6410: 2, 6406: 1, 6403: 1, 33319: 2, 32849: 3, 34842: 8, 34836: 16, 33326: 4, 33328: 8, 33325: 2, 33327: 4,
    33321: 1, 33323: 2, 33322: 2, 33330: 1, 33336: 2, 33339: 4, 33340: 8, 36756: 1, 36214: 4, 36208: 16, 33189: 2, 36194: 2, 37808: 1, 37840: 1,
    36492: 1, 36493: 1, 36283: .5, 36285: 1, 33776: .5, 33777: .5, 33779: 1, 35916: .5, 35917: .5, 35919: 1, 37492: .5, 37493: .5, 37496: 1, 37497: 1}[f] || 4); // the last two lines: packed blocks (BC7, RGTC, S3TC, ETC2)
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
  wrap('compressedTexImage2D', (...a) => lv(cur(a[0]), a[0] + ':' + a[1], typeof a[6] === 'number' ? a[6] : a[6]?.byteLength || 0)); // a number: blocks from a pixel buffer (lib/tex-pack.js)
  const storage = (t, n, f, w, h, d = 1) => { let s = 0; for (let i = 0; i < n; i++) { s += w * h * d * bpp(f); w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); } lv(cur(t), 's', s * (t === 34067 ? 6 : 1)); };
  wrap('texStorage2D', storage); wrap('texStorage3D', storage);
  wrap('deleteTexture', x => tex.delete(x));
  window.__glBytes = () => { let b = 0, t = 0; for (const v of buf.values()) b += v; for (const m of tex.values()) for (const k in m) t += m[k]; return [b, t]; };
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) P[k] = () => {};
  const ext = P.getExtension;
  P.getExtension = function (n) { const e = ext.call(this, n); if (n === 'WEBGL_multi_draw' && e) for (const k of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL', 'multiDrawElementsInstancedWEBGL', 'multiDrawArraysInstancedWEBGL']) e[k] = () => {}; return e; };
  Math.random = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);
})()`;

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
const base = `http://127.0.0.1:${server.address().port}/`;

async function measure(browser, name, view, query, quality) {
  const page = await browser.newPage(view), t0 = Date.now();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  await page.route(/cdn\.jsdelivr\.net/, r => r.fulfill({ status: 200, body: '', contentType: 'text/css' }));
  await page.addInitScript(GL_BYTES);
  if (quality) await page.addInitScript(q => { try { localStorage.setItem('seoulworld.ui.v1', JSON.stringify({ q })); } catch {} }, quality);
  await page.goto(`${base}?server=off&lang=en&${query}&lat=${AT[0]}&lon=${AT[1]}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game && getComputedStyle(document.getElementById('start')).display !== 'none', null, { timeout: 120e3 });
  // As long as the wait above: with another browser test beside it on a slow runner, the page answered after more than the usual 30 s.
  await page.click('#start', { timeout: 120e3 });
  const r = await page.evaluate(async ([lat, lon, headings]) => {
    const g = window.__game, delay = ms => new Promise(r => setTimeout(r, ms));
    for (let i = 0; i < 400 && !(g.worldFrames > 2); i++) await delay(100);
    if (g.frameGuard) g.frameGuard.sample = () => null;
    const idle = s => s && s.inFlight === 0 && s.queued === 0 && s.commitQueueLen === 0 && s.near >= 4;
    let settled = 0;
    for (let i = 0; i < 300 && settled < 3; i++) { await delay(200); settled = idle(g.streamer.stats()) ? settled + 1 : 0; }
    // Parts that are joined a moment after they arrive: the modelled blocks and their shadows.
    const joined = () => { const b = globalThis.__koopBlocks; return !b || b.pages.length > 2 && !b.busy; };
    let calm = 0, last = '';
    for (let i = 0; i < 100 && calm < 4; i++) {
      await delay(500);
      const now = [g.scene.children.length, g.renderer.info.memory.geometries, g.renderer.info.memory.textures].join();
      calm = joined() && now === last ? calm + 1 : 0; last = now;
    }
    // Moving cars and people change what is in view: stop them before counting.
    if (g.traffic) g.traffic.update = () => {};
    if (g.npc) g.npc.update = () => {};
    // Shadows of what stands still are kept from frame to frame and drawn anew only now and then (still-shadow.js,
    // far-shadow.js). Whether such a frame was the one counted used to be chance, so both kinds are counted by themselves.
    const views = [], anew = [], still = globalThis.__koopStill, far = g.scene.getObjectByName('far-shadow')?.shadow;
    const count = () => { g.renderer.render(g.scene, g.camera); const { calls, triangles } = g.renderer.info.render; return [calls, triangles / 1e6]; };
    for (const h of headings) {
      await g.shot(lat, lon, h, 1.7, 0, 60, 0);
      let least = count();
      for (let i = 0; i < 10; i++) { await delay(200); const c = count(); if (c[1] < least[1]) least = c; }
      views.push([h, least[0], +least[1].toFixed(2)]);
      if (far) far.needsUpdate = true;
      if (still) still.enabled = false;
      anew.push(+count()[1].toFixed(2));
      if (still) still.enabled = true;
      g.endShot();
    }
    const [b, t] = window.__glBytes();
    return { views, anew, settled, calm, gpuMB: [+(b / 1048576).toFixed(1), +(t / 1048576).toFixed(1)], dpr: g.renderer.getPixelRatio(), quality: g.env?.quality };
  }, [AT[0], AT[1], HEADINGS]);
  const medians = [];
  if (name === 'phone') for (const [site, lat, lon, eye, pitch, fov, model] of sites) {
    const shot = await page.evaluate(async ([lat, lon, eye, pitch, fov]) => {
      const g = window.__game;
      const shot = await g.shot(lat, lon, 0, eye, pitch, fov, 0);
      if (shot && !shot.settled) shot.settled = (await g.settleScene(30000)) > 1;
      return shot;
    }, [lat, lon, eye, pitch, fov]);
    if (!shot?.settled || shot.insideBuilding) throw Error(site + ' camera or streaming failed: ' + JSON.stringify(shot));
    // The measured palace is delivered separately after the terrain has settled.
    if (model) await page.waitForFunction(id => !!window.__game.scene.getObjectByName(id), model, { timeout: 60000 });
    const stats = sceneStats(await page.evaluate(sweep, { count: views, names }));
    console.log(`[scene-cost] phone ${site}: median ${stats.total} triangles, excluding heritage ${stats.ordinary} (target ${phoneTarget}, limit ${phoneLimit})`);
    if (stats.aboveTarget && !stats.over) {
      const prefix = process.env.GITHUB_ACTIONS ? '::warning::' : 'Warning: ';
      console.warn(prefix + site + ' median excluding heritage ' + stats.ordinary + ' exceeds design target ' + phoneTarget);
    }
    if (model && !stats.heritage) throw Error(site + ' did not draw any heritage geometry');
    medians.push({ site, ...stats });
  }
  await page.close();
  return { name, ...r, medians, errors, seconds: (Date.now() - t0) / 1e3 };
}

const browser = await launch();
let out;
try {
  out = await Promise.all([
    measure(browser, 'phone', { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, 'touch=1&lowspec=1'),
    measure(browser, 'desktop', { viewport: { width: 960, height: 540 } }, 'touch=0', process.env.GITHUB_ACTIONS ? 'low' : 'high'),
  ]);
} finally { await browser.close(); server.close(); }
let fail = [];
for (const r of out) {
  const c = CEIL[r.name], draws = Math.max(...r.views.map(v => v[1])), tris = Math.max(...r.views.map(v => v[2])), gpu = r.gpuMB[0] + r.gpuMB[1];
  console.log(`[scene-cost] ${r.name} (${r.quality}, dpr ${r.dpr}): draws ${r.views.map(v => v[1]).join('/')} (ceiling ${c.draws}), triangles ${r.views.map(v => v[2]).join('/')} M${c.tris ? ' (ceiling ' + c.tris + ')' : ''}, with all shadows drawn anew ${r.anew.join('/')} M${c.anew ? ' (ceiling ' + c.anew + ')' : ''}, GPU ${gpu.toFixed(1)} MB = buffers ${r.gpuMB[0]} + textures ${r.gpuMB[1]} (ceiling ${c.gpuMB})${r.settled < 3 ? ', streaming had not settled' : ''}, ${r.seconds.toFixed(0)} s`);
  if (r.errors.length) fail.push(`${r.name} page errors: ${r.errors.join(' | ')}`);
  if (draws > c.draws) fail.push(`${r.name} draws ${draws} > ${c.draws}`);
  for (const m of r.medians) if (m.over) fail.push(m.site + ' median excluding heritage ' + m.ordinary + ' > ' + phoneLimit);
  if (c.tris && tris > c.tris) fail.push(`${r.name} triangles ${tris} M > ${c.tris} M`);
  if (c.anew && Math.max(...r.anew) > c.anew) fail.push(`${r.name} triangles with all shadows drawn anew ${Math.max(...r.anew)} M > ${c.anew} M`);
  if (gpu > c.gpuMB) fail.push(`${r.name} GPU memory ${gpu.toFixed(1)} MB > ${c.gpuMB} MB`);
}
assert.deepEqual(fail, [], 'scene cost over its ceiling (CLAUDE.md 4): save as much as the change adds, or measure on a real device and raise the ceiling in the PR');
process.exit(0);
