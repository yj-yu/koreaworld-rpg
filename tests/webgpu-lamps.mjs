// Street lamps, signs and car lights near the viewer (src/webgpu/light/clusters.js, lamp-sources.js, city-lights.js).
// First the lists alone, then a small night street on a software adapter. node tests/webgpu-lamps.mjs [folder for pictures]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { CORE as MAP_CORE, MAST as MAP_MAST, POOL as MAP_POOL, falloff, STRENGTH } from '../public/app-ext/street-glow.js';
import { BEAM, HALF, LAMP, MOST, MOVING, PANEL, ROW, createClusters } from '../src/webgpu/light/clusters.js';
import { CORE, EVEN, MAST, POOL, SPREAD, falloff as single, drivingCars, movingLamps, signLamp, stillLamps } from '../src/webgpu/light/lamp-sources.js';
import { launch } from './helpers/webgpu-browser.mjs';
import { webgpuPlugin } from '../scripts/vite-webgpu.mjs';

const root = process.cwd(), save = process.argv[2], W = 480, H = 270;
{
  const g = createClusters();
  g.center(4200.4, 20, 7200.6); g.begin(0);
  assert.ok(g.add(LAMP, 4210, 30, 7205, 30, 1, 1, 1, 0, -1, 0, 10));
  assert.ok(!g.add(LAMP, 4200 + HALF + 60, 30, 7200, 30, 1, 1, 1, 0, -1, 0, 10), 'a lamp far outside takes no room');
  // No place inside the reach of a lamp may miss it.
  for (let a = 0; a < 6.3; a += .2) for (const r of [1, 12, 29]) assert.deepEqual(g.at(0, 4210 + r * Math.cos(a), 7205 + r * Math.sin(a)), [0]);
  assert.deepEqual(g.at(0, 4210 + 45, 7205), []);
  g.begin(1);
  for (let yaw = 0; yaw < 6.3; yaw += .5) {
    g.begin(1); g.add(BEAM, 4200, 20.6, 7200, 42, 1, 1, 1, Math.sin(yaw), 0, Math.cos(yaw), .7);
    for (const side of [-.45, 0, .45]) for (const d of [2, 20, 38]) assert.equal(g.at(1, 4200 + d * Math.sin(yaw + side), 7200 + d * Math.cos(yaw + side)).length, 1, `beam ${yaw} ${side} ${d}`);
  }
  // A full cell keeps the strongest.
  g.begin(0);
  for (let i = 0; i < 40; i++) g.add(LAMP, 4200, 30, 7200, 10, 1 + (i * 7) % 40, 0, 0, 0, -1, 0, 10);
  const kept = g.at(0, 4200, 7200).map(i => g.lamps[i * ROW + 4]);
  assert.deepEqual(kept, Array.from({ length: MOST }, (_, i) => 40 - i));
  g.limit = 6; g.begin(0);
  for (let i = 0; i < 40; i++) g.add(LAMP, 4200, 30, 7200, 10, 1 + (i * 7) % 40, 0, 0, 0, -1, 0, 10);
  assert.deepEqual(g.at(0, 4200, 7200).map(i => g.lamps[i * ROW + 4]), [40, 39, 38, 37, 36, 35]);
  g.begin(1);
  for (let i = 0; i < MOVING + 20; i++) g.add(PANEL, 4200, 21, 7200, 5, 1, 0, 0, 0, 0, 1, 0);
  assert.equal(g.layers[1].count, MOVING);
  // The two formulas of the map live in a file the bundle cannot import.
  for (const h of [5.2, MAST]) for (const r of [0, 7, 25]) assert.equal(single(r, h), falloff(r, h), 'SPREAD, POOL or CORE differs from street-glow.js');
  assert.deepEqual([MAST, POOL, CORE], [MAP_MAST, MAP_POOL, MAP_CORE]);
  // The shader of the single lamps: what a lamp at height h gives flat ground r metres from its foot.
  const flat = (r, h) => { const far = h * h + r * r, down = h / Math.sqrt(far); return h * h / far * ((down * down * (1 - SPREAD) + SPREAD) ** -1.5 + (h === MAST ? POOL * Math.exp((1 - 1 / (down * down)) / (CORE * CORE)) / down ** 3 : 0)) * down; };
  for (const h of [5.2, MAST]) for (const r of [0, 3, 8, 20]) assert.ok(Math.abs(flat(r, h) - falloff(r, h)) < 1e-9, 'the single lamp falls off like the map');
  assert.ok(fs.readFileSync('public/app-ext/street-glow.js', 'utf8').includes(`(1. + ${String(EVEN).slice(1)} * glowSum)`), 'EVEN differs from street-glow.js');
  assert.ok(fs.readFileSync('src/webgpu/light/city-lights.js', 'utf8').includes(`const STRENGTH = ${STRENGTH};`), 'STRENGTH differs from street-glow.js');
  // Masts close together carry weaker lamps, and no sign or car may give a number that is none.
  const lamp = (x, z) => ({ x, z, hx: x + 2, hz: z, y: 20 });
  g.limit = MOST; g.begin(0); stillLamps(g, { lamps: [lamp(4200, 7200)] }); const alone = g.lamps[4];
  g.begin(0); stillLamps(g, { lamps: [lamp(4200, 7200), lamp(4205, 7200), lamp(4210, 7200)] }); assert.ok(g.lamps[4] < alone * .9);
  const face = [100, 200, 0, 0, 0, 0, 0, 1, 1, 0], red = signLamp([face, 3, 2, .8, 3, 3.8, 1], { style: 'panel', bg: '#c92a2a', face: '#ffffff' });
  assert.deepEqual(red.slice(0, 3), [103, 3.4, 200.3]); assert.ok(red[6] > 1.5 * red[7]);
  signLamp([face, 3, .3, 4, 6, 10, 5], {}, '#1c5fb8').forEach(v => assert.ok(Number.isFinite(v)));
  const m = new Float32Array(32), im = { count: 2, instanceMatrix: { array: m } }; m[0] = 1; // the second one is hidden
  const agent = slot => ({ active: true, wid: 1.8, len: 4.5, slot, im, brk: slot === 0, motion: [0, 0, 0, 0, 4200, 20, 7210, 0, 1, 0, 0] });
  const cars = drivingCars({ traffic: { agents: [agent(0), agent(1), { ...agent(0), active: false }] } }, 1);
  assert.equal(cars.length, 1);
  g.begin(1); movingLamps(g, cars, 4200, 7200); assert.equal(g.layers[1].count, 2);
  for (const v of g.lamps) assert.ok(Number.isFinite(v));
  console.log('[PASS] lists: every lamp in reach is found, the strongest stay, formulas match the map');
}

const types = { '.js': 'text/javascript', '.html': 'text/html' }, plugin = webgpuPlugin(), self = { error(m) { throw Error(m); } };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/three\//, '/node_modules/three/build/'), file = path.join(root, rel);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  if (/build[\\/]three\.tsl\.js$/.test(file)) return void res.end(plugin.transform.call(self, fs.readFileSync(file, 'utf8'), file).code);
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await launch();
// Mean colour of a rectangle of the picture
const mean = (a, x0, y0, x1, y1) => { const s = [0, 0, 0]; let n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++, n++) for (let k = 0; k < 3; k++) s[k] += a[(y * W + x) * 4 + k]; return s.map(v => v / n); };
const sum = a => a[0] + a[1] + a[2];
try {
  for (const mode of ['webgl2', 'webgpu']) {
    const page = await browser.newPage();
    page.on('pageerror', e => console.log('PE', e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/tests/webgpu/lamps.html?touch=0&lamps=1`);
    await page.waitForFunction('window.ready');
    const up = await page.evaluate(m => window.start(m), mode);
    if (up.skipped) { console.log(`[SKIP] ${mode}: ${up.skipped}`); continue; }
    await page.evaluate(() => api.use('high'));
    const shot = async (name, light, frames = 14) => {
      await page.evaluate(([l, n]) => { if (l) api.light(l); api.draw(n); }, [light, frames]);
      const a = Buffer.from(await page.evaluate(() => api.shot()), 'base64');
      if (save) { const ppm = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H; i++) a.copy(ppm, i * 3, i * 4, i * 4 + 3); fs.writeFileSync(path.join(save, `lamps-${mode}-${name}.ppm`), Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), ppm])); }
      return a;
    };
    const masts = await shot('masts', {}), cars = await shot('cars', { masts: false, traffic: true });
    const dark = await shot('dark', { masts: false }), sign = await shot('sign', { masts: false, signs: true });
    assert.deepEqual(await page.evaluate(() => [api.errors, api.picture.failed]), [[], false], mode);
    const road = [180, 200, 300, 240], beam = [215, 160, 260, 190], pavement = [290, 155, 370, 180];
    assert.ok(sum(mean(masts, ...road)) > 120, mode + ': the masts light the road');
    if (mode === 'webgl2') {
      assert.equal(await page.evaluate(() => api.cityLamps.reach.x), 0, 'WebGL 2 keeps the map alone');
      assert.ok(Math.abs(sum(mean(cars, ...beam)) - sum(mean(dark, ...beam))) < 1);
      console.log('[PASS] webgl2: lamps stay in the ground map'); continue;
    }
    assert.ok(sum(mean(cars, ...beam)) > sum(mean(dark, ...beam)) + 60, 'headlights reach the road');
    const s = mean(sign, ...pavement), d = mean(dark, ...pavement);
    assert.ok(s[0] > d[0] + 6 && s[0] - d[0] > 4 * (s[2] - d[2]), `a red sign lights the pavement red, ${s} against ${d}`);
    // The road below the masts is as bright as the map makes it, so nothing shows where one hands over to the other.
    const map = await page.evaluate(() => { api.lights.version = 'map'; api.keep = api.cityLamps.follow; api.cityLamps.follow = () => api.cityLamps.reach.set(0, 0, 0, 0); api.light({}); api.draw(14); return api.shot(); }).then(b => Buffer.from(b, 'base64'));
    const ratio = sum(mean(masts, ...road)) / sum(mean(map, ...road));
    assert.ok(ratio > .85 && ratio < 1.2, `single lamps against the map on the road: ${ratio}`);
    await page.evaluate(() => { api.cityLamps.follow = api.keep; });
    // Objects that stand still are skipped by still.js. A car that drives has to light them all the same.
    const first = await shot('drive-0', { masts: false, traffic: true });
    await page.evaluate(() => { api.cars[1].motion[4] -= 5; });
    assert.ok(Math.abs(sum(mean(await shot('drive-1', null), ...beam)) - sum(mean(first, ...beam))) > 10, 'light follows a car over still ground');
    assert.deepEqual(await page.evaluate(() => [...api.picture.still.reasons]), [], 'the shared buffers must not send shaders to the slow path');
    // By day no lamp is looked at.
    await page.evaluate(() => { api.lights.glow = 0; api.draw(1); });
    assert.deepEqual(await page.evaluate(() => [api.cityLamps.reach.x, api.lights.own]), [0, null]);
    console.log(`[PASS] webgpu: masts, headlights and signs light the street, ${ratio.toFixed(2)} of the map on the road`);
  }
} finally { await browser.close(); server.close(); }
