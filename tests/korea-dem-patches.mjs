// Baked DEM patches (src/dem-patches.js, public/data/dem-patches.bin from scripts/bake-dem-patches.mjs) for a blocked terrarium network:
// gpu-a shots-1215-c Mokpo Yudalsan yd0, yd1, yd4 ground 16.4, 17.6, 17.3 m (= the 2 km overview 16.3, 17.7, 17.3 m; DEM 66, 120, 97 m),
// 2 m relief within 60 m, after the DEM retry: every terrarium request of that run failed.
//  1. codec round trip, bilinear sample, edge feather
//  2. the file: the view spots of public/journey/view-data.js including Mokpo Yudalsan; summits agree with view-top.js (same z14 samples)
//  3. korea-stream with every terrarium request failing (canvas stand-in): the first build is the overview (one failed request usually
//     recovers on the retry; the patch file is not fetched), the rebuild after DEM_RETRY_MS stands Yudalsan from the patch (slope, summit,
//     60 m relief), not eased down by the offline coast pass; a tile with no patch stays on the overview
// Run: node tests/korea-dem-patches.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import { encodeDemPatches, decodeDemPatches, patchHeight, PATCH_R, PATCH_CELL, PATCH_FEATHER } from '../src/dem-patches.js';

import { fileURLToPath } from 'node:url';
import { regionalViews } from '../scripts/viewpoint-peaks.mjs';
import { createViewCore } from '../public/journey/view-core.js';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const man = JSON.parse(rd('public/chunks/manifest.json')), O = man.origin, xz = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];

// 1. codec
{
  const n = 5, h = new Int16Array(n * n).map((_, k) => k * 10);
  const ps = [{ name: '시험 언덕', x0: 1000, z0: -2000, n, cell: 30, h }, { name: 'b', x0: 0, z0: 0, n: 2, cell: 10, h: new Int16Array([1, 2, 3, 4]) }];
  const back = decodeDemPatches(encodeDemPatches(ps));
  assert.equal(back.length, 2); assert.equal(back[0].name, '시험 언덕'); assert.deepEqual([...back[0].h], [...h]); assert.equal(back[0].x1, 1120); assert.deepEqual([...back[1].h], [1, 2, 3, 4]);
  const [v, w] = patchHeight(back, 1045, -1985); assert.ok(Math.abs(v - 4.0) < 1e-6, String(v));
  assert.ok(w > 0 && w < 1, 'inside the feather');
  assert.equal(patchHeight(back, 999, -1985), null); assert.deepEqual(decodeDemPatches(new ArrayBuffer(4)), []); assert.deepEqual(decodeDemPatches(null), []);
  const packed = encodeDemPatches(ps);
  for (let length=0; length<packed.byteLength; length++) {
    assert.deepEqual(decodeDemPatches(packed.slice(0,length)), [], 'partial hill file at byte '+length);
  }
  for (const corrupt of [
    d=>d.setUint16(6,1,true),
    d=>d.setFloat32(8,NaN,true),
    d=>d.setUint16(16,1,true),
    d=>d.setUint16(18,0,true),
    d=>d.setUint8(20,255)
  ]) {
    const bad = packed.slice(0);
    corrupt(new DataView(bad));
    assert.deepEqual(decodeDemPatches(bad), []);
  }
  assert.ok(PATCH_R === 1500 && PATCH_CELL === 30 && PATCH_FEATHER === 300);
}
console.log('[PASS] 1. codec, bilinear sample, feather');

// 2. the baked file
const { VIEW_DATA } = await import('../public/journey/view-data.js');
const { VIEW_TOP } = await import('../public/journey/view-top.js');
const fb = fs.readFileSync(path.join(ROOT, 'public/data/dem-patches.bin')), P = decodeDemPatches(fb.buffer.slice(fb.byteOffset, fb.byteOffset + fb.byteLength));
assert.deepEqual(P.map(p => p.name), VIEW_DATA.views.map(v => v[0]));
assert.ok(fb.length < 300e3, `${fb.length} bytes`);
for (const p of P) {
  const compact = regionalViews.some(([id]) => id === p.name);
  assert.equal(p.n, compact ? 21 : 101);
  assert.equal(p.cell, compact ? 50 : PATCH_CELL);
  const t = VIEW_TOP[p.name]; assert.ok(t, p.name);
  const [x, z] = xz(t[0], t[1]), [h, w] = patchHeight(P, x, z);
  if (compact) {
    const core = createViewCore(VIEW_DATA, xz, {}, VIEW_TOP);
    assert.ok(core.isTop(x, z, (a, b) => {
      const [height, weight] = patchHeight(P, a, b);
      assert.equal(weight, 1);
      return height;
    }), p.name);
  }
  assert.equal(w, 1); assert.ok(Math.abs(h - t[2]) < 8, `${p.name}: patch ${h.toFixed(1)} view-top ${t[2]}`);
}
console.log(`[PASS] 2. ${P.length} patches (${(fb.length / 1024).toFixed(0)} KB): view spots including Mokpo Yudalsan, summits agree with view-top`);

// 3. korea-stream with a blocked terrarium network
const PEAK = [34.78995, 126.37251], YD = [['yd0', 34.7880, 126.3780, 66], ['yd1', 34.7888, 126.3772, 120], ['yd4', 34.7875, 126.3768, 97]];
let patchGets = 0;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.includes('elevation-tiles')) throw new TypeError('Failed to fetch');
  if (/^https?:/.test(s)) throw new TypeError('Failed to fetch');
  if (s.endsWith('dem-patches.bin')) patchGets++;
  const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, ''));
  return fs.existsSync(fp) ? new Response(fs.readFileSync(fp)) : new Response(null, { status: 404 });
};
globalThis.createImageBitmap = async blob => { const p = PNG.sync.read(Buffer.from(await blob.arrayBuffer())); return { data: p.data, close() {} }; };
globalThis.OffscreenCanvas = class { getContext() { let d = new Uint8ClampedArray(256 * 256 * 4); return { clearRect() { d.fill(0); }, drawImage(b) { d = new Uint8ClampedArray(b.data); }, getImageData() { return { data: d }; } }; } };
let T = 1e12; Date.now = () => T;
const { createKoreaStreamer, DEM_RETRY_MS } = await import('../src/korea-stream.js');
const { decodeTerrainTile } = await import('../src/chunk-decode.js');
const kr = createKoreaStreamer({ scene: null, manifest: man, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
const hAt = (t, x, z) => { const i = Math.round((x - t.x0) / 10), j = Math.round((z - t.z0) / 10); return i < 0 || j < 0 || i >= t.n || j >= t.n ? undefined : t.heights[j * t.n + i]; };
const tiles = new Map(), build = async (x, z) => { const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), k = `${tx},${tz}`; const t = decodeTerrainTile(await kr.buildTerrain(tx, tz)); tiles.set(k, t); return t; };
const pts = [...YD.map(([id, la, lo, dem]) => [id, ...xz(la, lo), dem]), ['top', ...xz(...PEAK), 198]];
for (const [, x, z] of pts) if (!tiles.has(`${Math.floor(x / 1000)},${Math.floor(z / 1000)}`)) await build(x, z);
for (const [id, x, z] of pts) { const t = tiles.get(`${Math.floor(x / 1000)},${Math.floor(z / 1000)}`); assert.ok(hAt(t, x, z) < 30 && kr.macroHeightAt(x, z) < 30, `${id}: first miss builds the flat overview (${hAt(t, x, z)})`); }
assert.equal(patchGets, 0, 'one failed request does not fetch the patch file');
T += DEM_RETRY_MS + 1; tiles.clear();
for (const [, x, z] of pts) if (!tiles.has(`${Math.floor(x / 1000)},${Math.floor(z / 1000)}`)) await build(x, z);
assert.equal(patchGets, 1, 'fetched once');
const res = [];
for (const [id, x, z, dem] of pts) {
  const t = tiles.get(`${Math.floor(x / 1000)},${Math.floor(z / 1000)}`), h = hAt(t, x, z);
  let lo = 1e9, hi = -1e9; for (let a = 0; a < 16; a++) for (const r of [20, 40, 60]) { const v = hAt(t, x + r * Math.cos(a * Math.PI / 8), z + r * Math.sin(a * Math.PI / 8)); if (v !== undefined) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }
  res.push(`${id} ${h.toFixed(1)} m (relief ${(hi - lo).toFixed(1)})`);
  assert.ok(Math.abs(h - dem) < 8, `${id}: ${h} against DEM ${dem}`); assert.ok(hi - lo > 15, `${id}: relief ${hi - lo}`);
}
// far from every patch (Mokpo station area 5 km east): still the overview
const [fx, fz] = xz(34.7910, 126.4400), ft = await build(fx, fz); T += DEM_RETRY_MS * 3; const ft2 = await build(fx, fz);
assert.ok(Math.abs(hAt(ft, fx, fz) - hAt(ft2, fx, fz)) < 0.01, 'no patch: the rebuild is the same overview ground');
assert.equal(kr.demMissed(Math.floor(pts[0][1] / 1000), Math.floor(pts[0][2] / 1000)), true, 'still retried on the network');
console.log(`[PASS] 3. blocked network: first build overview, the rebuild stands Yudalsan from the patch (${res.join(', ')}); no patch, no change`);
// 4. The first miss in the two narrow valleys needs a local surface. A working
// Terrarium service always wins, for the fast and the detailed terrain alike.
{
  const oldFetch = globalThis.fetch, seen = [];
  const world = async seoulTilesByNum => {
    const stream = createKoreaStreamer({ manifest: man, assetUrl: p => p, seoulTilesByNum });
    await stream.readyP;
    return async (tx, tz, fast = true) => decodeTerrainTile(await stream.buildTerrain(tx, tz, undefined, fast), true);
  };
  const data = Buffer.alloc(256 * 256 * 4).fill(Buffer.from([128, 222, 0, 255]));
  const image = PNG.sync.write({ width: 256, height: 256, data });
  let live = false, torn = false;
  globalThis.fetch = async url => {
    const s = String(url);
    if (s.includes('elevation-tiles')) {
      const present = live === true || live === 'partial' && s.includes('/14/14046/6356.png');
      return present ? new Response(image) : new Response(null, { status: 404 });
    }
    if (/^https?:/.test(s)) return new Response(null, { status: 404 });
    if (/\/(arihills|yangbangsan|pangyo)\.bin$/.test(s)) {
      seen.push(s);
      if (torn) return new Response(fs.readFileSync(path.join(ROOT, 'public', s)).subarray(0, -1));
    }
    return oldFetch(url);
  };
  const here = await world();
  await here(142, 22); await here(119, 66); await here(40, 40);
  assert.deepEqual(seen, [], 'no valley sample requests beyond either crop');
  for (const [file, ax, az, bx, bz, summit, foot] of [
    ['data/arihills.bin', 146260, 22670, 145310, 22910, 559, 297],
    ['data/yangbangsan.bin', 124040, 66470, 122860, 65220, 546, 156],
  ]) {
    const buf = fs.readFileSync(path.join(ROOT, 'public', file));
    const ps = decodeDemPatches(Uint8Array.from(buf).buffer);
    assert.equal(ps.length, 1); assert.ok(buf.length < 10000); assert.match(ps[0].name, /Copernicus WorldDEM-90/);
    const { x0 } = ps[0];
    assert.equal(patchHeight(ps, x0, az, 1200)[1], 0);
    assert.equal(patchHeight(ps, x0 + 600, az, 1200)[1], .5);
    assert.equal(patchHeight(ps, ax, az, 1200)[1], 1);
    const tx = Math.floor(ax / 1000), tz = Math.floor(az / 1000);
    for (const fast of [true, false]) {
      const a = await here(tx, tz, fast), b = await here(tx - 1, tz, fast);
      const c = file.includes('arihills') ? b : await here(Math.floor(bx / 1000), Math.floor(bz / 1000), fast);
      assert.ok(Math.abs(hAt(a, ax, az) - summit) < 3 && Math.abs(hAt(c, bx, bz) - foot) < 3, file);
      for (let z = tz * 1000; z <= tz * 1000 + 1000; z += 10) {
        assert.equal(hAt(a, tx * 1000, z), hAt(b, tx * 1000, z), 'shared edge at ' + z);
      }
    }
  }
  assert.deepEqual(seen, ['data/arihills.bin', 'data/yangbangsan.bin'], 'one shared request per valley');
  // The Pangyo atlas stores only the cut and fill. The ungraded cells
  // beside the entries of H Square used to stand up to 21 m above them.
  seen.length = 0;
  for (const fast of [true, false]) {
    const tile = await here(11, 18, fast);
    for (const [x, z] of [[11670, 18290], [11620, 18300]]) {
      assert.ok(Math.abs(hAt(tile, x, z) - 46.4) < .11, 'Pangyo entrance at ' + x);
    }
    for (let z = 18190; z <= 18380; z += 10) for (let x = 11430; x <= 11770; x += 10) {
      const h = hAt(tile, x, z);
      for (const p of [[x + 10, z], [x, z + 10]]) {
        assert.ok(Math.abs(h - hAt(tile, ...p)) < 3, 'abrupt step at ' + p);
      }
    }
    const third = await here(9, 17, fast);
    const west = await here(10, 17, fast), east = await here(11, 17, fast);
    // The white footbridge is at 68 m. The coarse overview could rise
    // through its deck and push walkers sideways between the two shops.
    assert.ok(Math.abs(hAt(west, 10580, 17120) - 62.2) < .11, 'I-Square pond court');
    for (let z = 17030; z <= 17100; z += 10) assert.ok(hAt(west, 10600, z) < 65, 'clear below the bridge at ' + z);
    assert.ok(Math.abs(hAt(third, 9320, 17170) - 77.5) < .11, 'third valley street');
    for (let z = 17000; z <= 18000; z += 10) for (let x = 9980; x <= 10020; x += 10) {
      assert.equal(hAt(third, x, z), hAt(west, x, z), 'terrace margin at ' + [x, z]);
    }
    for (let z = 17580; z <= 18000; z += 10) for (let x = 10980; x <= 11020; x += 10) {
      assert.equal(hAt(west, x, z), hAt(east, x, z), 'Pangyo shared margin at ' + [x, z]);
    }
  }
  assert.deepEqual(seen, ['data/pangyo.bin'], 'Pangyo shares the first offline request');
  // A cold arrival loads Seoul's edge too. Blending the recorded
  // samples a second time changes the reference for every pad in a tile.
  const seoul = new Map();
  for (const tx of [8, 9, 10]) {
    const bytes = fs.readFileSync(path.join(ROOT, 'public/chunks', `height_${tx}_16.bin`));
    seoul.set(tx * 65536 + 16, decodeTerrainTile(Uint8Array.from(bytes).buffer, true));
  }
  const joined = await world(seoul);
  for (const [tx, level] of [[9, 134.5], [10, 129.1]]) {
    const tile = await joined(tx, 17), x = tx * 1000 + 50;
    assert.ok(Math.abs(hAt(tile, x, 17050) - level) < .11, 'reference for Pangyo tile ' + tx);
    assert.equal(hAt(tile, x, 17000), hAt(seoul.get(tx * 65536 + 16), x, 17000));
  }
  torn = true;
  const broken = await world();
  assert.ok(hAt(await broken(146, 22), 146260, 22670) > 640, 'damaged crop leaves the overview usable');
  torn = false; live = 'partial'; seen.length = 0;
  const mixed = await (await world())(145, 22, false);
  assert.equal(hAt(mixed, 145920, 22720), 222, 'one online tile covers the east');
  assert.ok(Math.abs(hAt(mixed, 145310, 22910) - 297) < 3, 'the west still gets local heights');
  assert.deepEqual(seen, ['data/arihills.bin']);
  live = true; seen.length = 0;
  const detailed = await world();
  for (const fast of [true, false]) {
    assert.equal(hAt(await detailed(146, 22, fast), 146260, 22670), 222);
    assert.equal(hAt(await detailed(124, 66, fast), 124040, 66470), 222);
    assert.equal(hAt(await detailed(9, 17, fast), 9050, 17050), 222, 'live third valley terrain');
    const liveSquare = await detailed(11, 18, fast);
    assert.equal(hAt(liveSquare, 11670, 18290), 222, 'live heights are retained');
  }
  assert.deepEqual(seen, [], 'no valley files fetched on live terrain');
  globalThis.fetch = oldFetch;
}
console.log('[PASS] 4. Pangyo, Jeongseon and Danyang on both grids, first miss, failed crop, edges and live DEM');
// 5. a terrarium request that never answers times out (DEM_TIMEOUT_MS, shortened here) into a recorded miss; the caller's abort still aborts
{
  const { DEM_TIMEOUT_MS } = await import('../src/korea-stream.js');
  const TO = AbortSignal.timeout.bind(AbortSignal); let asked = 0; AbortSignal.timeout = ms => { asked = ms; return TO(60); };
  globalThis.fetch = async (url, o) => {
    const s = String(url);
    if (s.includes('elevation-tiles')) return new Promise((_, rej) => { const g = o?.signal; if (!g) return; if (g.aborted) return rej(g.reason); g.addEventListener('abort', () => rej(g.reason), { once: true }); });
    const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, ''));
    return fs.existsSync(fp) ? new Response(fs.readFileSync(fp)) : new Response(null, { status: 404 });
  };
  const k2 = createKoreaStreamer({ scene: null, manifest: man, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await k2.readyP;
  const [x, z] = xz(34.7880, 126.3780), tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), t0 = performance.now();
  // node unrefs AbortSignal.timeout timers: keep the event loop alive while the build waits (a page always has one)
  const keep = setInterval(() => {}, 1000), t = decodeTerrainTile(await k2.buildTerrain(tx, tz)); clearInterval(keep);
  assert.equal(asked, DEM_TIMEOUT_MS); assert.ok(DEM_TIMEOUT_MS >= 5e3 && DEM_TIMEOUT_MS <= 30e3);
  assert.ok(t.n > 0 && k2.demMissed(tx, tz), 'hung request: tile built and recorded as a miss'); assert.ok(performance.now() - t0 < 20e3);
  const ac = new AbortController(), p = k2.buildTerrain(tx + 1, tz, ac.signal); ac.abort();
  const keep2 = setInterval(() => {}, 1000); await assert.rejects(p, e => e?.name === 'AbortError', 'caller abort still aborts'); clearInterval(keep2);
  AbortSignal.timeout = TO;
}
console.log('[PASS] 5. a hung terrarium request times out into a recorded miss; the caller abort still aborts');
for (const s of [rd('src/dem-patches.js'), rd('public/app-ext/korea-stream.js'), rd('scripts/bake-dem-patches.mjs'), rd('tests/korea-dem-patches.mjs')]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));
console.log('=== KOREA DEM PATCHES TESTS PASSED ===');
process.exit(0);
