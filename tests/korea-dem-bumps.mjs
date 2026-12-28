// 지방 도심 땅 높이 혹(src/korea-stream.js buildTerrain bumpD, BUMP_*): gpu-a shots-1215-k 대구 동성로 ds1 63.3 m(둘레 48~53 m, ±60 m 높이 차 36 m),
// 광주 충장로 cr2 65.9 m(둘레 52~56 m, 찻길이 둔덕처럼 솟음). terrarium(SRTM 레이더 표면)이 빽빽한 도심 건물 덩이를 폭 75~100 m, 높이 15~35 m 둔덕으로 읽음.
// 이제 20 m 격자에서 열림(최소 뒤 최대, 180 m)으로 좁은 둔덕만 깎음(낮추기만). 2 km 개요가 평평한 곳(부산 용두산,감천 같은 산동네는 안 깎음)과
// 깎인 땅의 200 m 안 높이 차가 작은 곳(실제 산 비탈은 안 깎음)에서만, 지어진 땅(시가지,광장,맨땅)에서만.
// 네트워크 없이: 합성 terrarium PNG(평평한 50 m 도시, 대전시청은 58 m + 건물 둔덕 + 넓은 산)와 캔버스 흉내(pngjs), korea-dem-retry.mjs 와 같은 방식
// Run: node tests/korea-dem-bumps.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const ROOT = process.cwd();
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const { WORLD_STATIC } = await import('../scripts/lib/world-static.mjs'); // landmark list (towers)
const KS = await import('../src/korea-stream.js');
const { decodeTerrainTile } = await import('../src/chunk-decode.js');
const man = JSON.parse(rd('public/chunks/manifest.json')), O = man.origin, xz = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const DS1 = xz(35.8698, 128.5952), YONG = xz(35.1008, 129.0326);
const tx = Math.floor(DS1[0] / 1000), tz = Math.floor(DS1[1] / 1000);
// bumps: [x, z, radius m, height m]; a cosine dome, like a dense city block in the radar surface
const SEAM = [(tx + 1) * 1000, DS1[1] + 150], HILL = [DS1[0] - 450, DS1[1] + 520];
// Daejeon City Hall straddles two tiles. Match the flat street to the landmark's
// 58.05 m base, so the 27 m synthetic bump sits at 85 m. Absolute terrace heights
// must use the same datum as the street on both sides of the tile boundary.
const HALL = xz(36.3504, 127.3845), HALL_GROUND = 58;
const DURYU = (l => xz(l.lat, l.lon))(WORLD_STATIC.heroLandmarks.find(l => l.id === 'daegu-83-tower'));
// Seomyeon in Busan, beside a 427 m mountain: the overview is not flat, the towers of the block explain the mound (EDGE: a mound over a tile edge there)
const SEO = xz(35.1565, 129.0564), EDGE = [184000, 267300];
const bumps = [[88381, 27309, 75, 25], [88607, 26841, 75, 25], [...SEO, 75, 25], [...EDGE, 45, 20], [...HALL, 75, 27], [...DURYU, 75, 60], [...DS1, 45, 30], [...SEAM, 40, 20], [...YONG, 45, 30]];
const ground = (x, z) => {
  let h = Math.abs(x - HALL[0]) < 4000 && Math.abs(z - HALL[1]) < 4000 ? HALL_GROUND : 50;
  for (const [bx, bz, r, a] of bumps) { const d = Math.hypot(x - bx, z - bz); if (d < r) h += a * .5 * (1 + Math.cos(Math.PI * d / r)); }
  // a broad hill: 70 m high, slope 0.2 (a real hill flank, 350 m radius)
  h += Math.max(0, 70 - Math.hypot(x - HILL[0], z - HILL[1]) * .2);
  return h;
};
const z2ll = (z, x, y) => { const n = 2 ** z; return [Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI, x / n * 360 - 180]; };
const synth = (z, mx, my) => {
  const p = new PNG({ width: 256, height: 256 });
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
    const [la, lo] = z2ll(z, mx + (i + .5) / 256, my + (j + .5) / 256), h = ground(...xz(la, lo)) + 32768, o = (j * 256 + i) * 4;
    p.data[o] = Math.floor(h / 256); p.data[o + 1] = Math.floor(h) % 256; p.data[o + 2] = Math.round((h % 1) * 256) % 256; p.data[o + 3] = 255;
  }
  return PNG.sync.write(p);
};
const pngs = new Map();
globalThis.fetch = async url => {
  const s = String(url);
  if (s.includes('elevation-tiles')) { const m = s.match(/(\d+)\/(\d+)\/(\d+)\.png$/), k = m.slice(1).join('/'); if (!pngs.has(k)) pngs.set(k, synth(+m[1], +m[2], +m[3])); return new Response(pngs.get(k), { status: 200 }); }
  if (/^https?:/.test(s)) return new Response(null, { status: 404 });
  const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, ''));
  return fs.existsSync(fp) ? new Response(fs.readFileSync(fp)) : new Response(null, { status: 404 });
};
globalThis.createImageBitmap = async blob => { const p = PNG.sync.read(Buffer.from(await blob.arrayBuffer())); return { data: p.data, close() {} }; };
globalThis.OffscreenCanvas = class { getContext() { let d = new Uint8ClampedArray(256 * 256 * 4); return { clearRect() { d.fill(0); }, drawImage(b) { d = new Uint8ClampedArray(b.data); }, getImageData() { return { data: d }; } }; } };

const kr = KS.createKoreaStreamer({ scene: null, manifest: man, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
const tiles = new Map(), tile = async (a, b) => { const k = `${a},${b}`; if (!tiles.has(k)) tiles.set(k, decodeTerrainTile(await kr.buildTerrain(a, b))); return tiles.get(k); };
const hAt = (t, x, z) => t.heights[Math.round((z - t.z0) / 10) * t.n + Math.round((x - t.x0) / 10)];
const cAt = (t, x, z) => t.cover[Math.round((z - t.z0) / 10) * t.n + Math.round((x - t.x0) / 10)];
const relief = (t, x, z, r) => { let lo = 1e9, hi = -1e9; for (let dz = -r; dz <= r; dz += 10) for (let dx = -r; dx <= r; dx += 10) { const h = hAt(t, x + dx, z + dz); lo = Math.min(lo, h); hi = Math.max(hi, h); } return hi - lo; };

// 1. Dongseongno ds1: the 30 m building mound is cut to the street (built ground, flat overview)
{
  const t = await tile(tx, tz), h = hAt(t, ...DS1), r = relief(t, ...DS1, 60);
  assert.ok([0, 4, 12, 13, 14].includes(cAt(t, ...DS1)), `ds1 is built ground (cover ${cAt(t, ...DS1)})`);
  assert.ok(h < 53, `ds1 mound cut: ${h.toFixed(1)} m (ground 50 m, mound top 80 m)`);
  assert.ok(r < 5, `ds1 relief within 60 m ${r.toFixed(1)} m (was 30 m)`);
  // never raised: flat ground stays where it was
  for (const [dx, dz] of [[200, 0], [0, -200], [-150, -150]]) { const g = ground(DS1[0] + dx, DS1[1] + dz), v = hAt(t, DS1[0] + dx, DS1[1] + dz); assert.ok(v <= g + .3 && v > g - 1, `flat ground kept at +${dx},${dz}: ${v.toFixed(2)} vs ${g.toFixed(2)}`); }
  console.log(`[PASS] 1. Dongseongno ds1: building mound 80 m cut to ${h.toFixed(1)} m, relief within 60 m ${r.toFixed(1)} m, flat ground unchanged`);
}
// 2. the broad hill keeps its crest and flanks (relief of the opened ground over 35 m within 200 m: a real hill)
{
  const t = await tile(Math.floor(HILL[0] / 1000), Math.floor(HILL[1] / 1000)), c = hAt(t, ...HILL), f = hAt(t, HILL[0] + 150, HILL[1]);
  assert.ok(c > ground(...HILL) - 3, `hill crest kept: ${c.toFixed(1)} vs ${ground(...HILL).toFixed(1)}`);
  assert.ok(Math.abs(f - ground(HILL[0] + 150, HILL[1])) < 2, `hill flank kept: ${f.toFixed(1)} vs ${ground(HILL[0] + 150, HILL[1]).toFixed(1)}`);
  console.log(`[PASS] 2. a broad 70 m hill next to the centre keeps its crest (${c.toFixed(1)} m) and flanks`);
}
// 3. a mound on a tile seam: both tiles cut it the same way (global 20 m lattice, margin BUMP_M)
{
  const a = await tile(tx, tz), b = await tile(tx + 1, tz);
  let worst = 0, n = 0;
  for (let dz = -60; dz <= 60; dz += 10) for (const x of [SEAM[0] - 20, SEAM[0] - 10, SEAM[0], SEAM[0] + 10, SEAM[0] + 20]) { worst = Math.max(worst, Math.abs(hAt(a, x, SEAM[1] + dz) - hAt(b, x, SEAM[1] + dz))); n++; }
  const h = hAt(a, ...SEAM);
  assert.ok(h < ground(...SEAM) - 10, `seam mound cut: ${h.toFixed(1)} vs ${ground(...SEAM).toFixed(1)}`);
  assert.ok(worst < 0.01, `tiles agree on the seam: worst ${worst.toFixed(3)} m`);
  console.log(`[PASS] 3. a mound across a tile seam is cut to ${h.toFixed(1)} m in both tiles, ${n} shared cells agree within ${worst.toFixed(4)} m`);
}
// 4. a hilly city (Busan Yongdusan: 2 km overview relief 60 m) keeps the same mound: no cut where the overview is not flat
{
  const t = await tile(Math.floor(YONG[0] / 1000), Math.floor(YONG[1] / 1000)), h = hAt(t, ...YONG);
  assert.ok(h > ground(...YONG) - 1, `Yongdusan mound kept: ${h.toFixed(1)} vs ${ground(...YONG).toFixed(1)}`);
  console.log(`[PASS] 4. Busan Yongdusan (hilly overview) keeps the same mound (${h.toFixed(1)} m)`);
}
// 4a. ... but a mound that the buildings on it explain is cut there too, alike in both tiles of an edge
{
  const at = async (x, z, a = Math.floor(x / 1000)) => hAt(await tile(a, Math.floor(z / 1000)), x, z), r10 = v => Math.round(v / 10) * 10;
  const h = await at(r10(SEO[0]), r10(SEO[1])); let worst = 0;
  assert.ok(h < 56, `Seomyeon tower mound cut: ${h.toFixed(1)} m (ground 50 m, mound top 75 m)`);
  for (let dz = -60; dz <= 60; dz += 10) worst = Math.max(worst, Math.abs(await at(EDGE[0], EDGE[1] + dz, 183) - await at(EDGE[0], EDGE[1] + dz, 184)));
  assert.ok(await at(...EDGE) < ground(...EDGE) - 3 && worst < .01, `cut alike over the tile edge: ${(await at(...EDGE)).toFixed(1)} m, worst ${worst.toFixed(3)} m`);
  // the same mound with no buildings on it is a knoll; low houses explain a metre or two
  const box = (x, z, w, h) => ({ pts: [x - w, z - w, x + w, z - w, x + w, z + w, x - w, z + w], x0: x - w, x1: x + w, z0: z - w, z1: z + w, h }), m = b => Math.max(...KS.massCut(b, 21, 10, 0, 0));
  assert.equal(m([]), 0); assert.ok(m([box(100, 100, 25, 120)]) > 20);
  assert.ok(m(Array.from({ length: 100 }, (_, k) => box(k % 10 * 20 + 10, Math.floor(k / 10) * 20 + 10, 6, 6))) < 2, 'low houses do not level a hill');
  console.log(`[PASS] 4a. Seomyeon tower mound 75 m cut to ${h.toFixed(1)} m, tiles agree within ${worst.toFixed(4)} m, no buildings no cut`);
}
// 4b. Daejeon City Hall: the mound of the tower is cut on the park cells beside it too
{
  let left = 0, park = 0;
  for (let dz = -100; dz <= 100; dz += 10) for (let dx = -100; dx <= 100; dx += 10) {
    const x = HALL[0] + dx, z = HALL[1] + dz, t = await tile(Math.floor(x / 1000), Math.floor(z / 1000)), c = cAt(t, x, z);
    if (c === 3) continue;
    if (!KS.BUMP_COV.has(c)) park++;
    left = Math.max(left, Math.abs(hAt(t, x, z) - HALL_GROUND));
  }
  assert.ok(park > 0, 'sampling the parks beside the tower');
  const txHall = Math.floor(HALL[0] / 1000), tzHall = Math.floor(HALL[1] / 1000), seam = (tzHall + 1) * 1000;
  const north = await tile(txHall, tzHall), south = await tile(txHall, tzHall + 1);
  for (let dx = -100; dx <= 100; dx += 10) {
    const x = HALL[0] + dx;
    assert.ok(Math.abs(hAt(north, x, seam) - hAt(south, x, seam)) < .01, `city hall seam at ${x},${seam}`);
  }
  assert.ok(left < 6, `height error beside the tower: ${left.toFixed(1)} m of 27 m`);
  console.log(`[PASS] 4b. Daejeon City Hall within ${left.toFixed(1)} m of street level, ${park} park cells, 21 shared vertices`);
}
// 4c. Daegu 83 Tower stands on a real wooded hill (Duryusan): its hill stays
{
  const t = await tile(Math.floor(DURYU[0] / 1000), Math.floor(DURYU[1] / 1000)), h = hAt(t, ...DURYU);
  assert.ok(h > ground(...DURYU) - 5, `Duryusan kept: ${h.toFixed(1)} vs ${ground(...DURYU).toFixed(1)}`);
  console.log(`[PASS] 4c. Daegu 83 Tower keeps its hill (${h.toFixed(1)} m)`);
}
// 4d. At Wonju the exclusion covers two wings and a long footbridge.
// Replacing the buildings must not lower the ridge or the road beyond.
{
  const { setSeoulHeroLandmarks } = await import('../src/districts.js');
  const sites = WORLD_STATIC.heroLandmarks;
  const north = await tile(88, 26), south = await tile(88, 27);
  setSeoulHeroLandmarks(sites.filter(l => l.id !== 'wonju-hira'));
  try {
    const before = KS.createKoreaStreamer({ scene: null, manifest: man, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
    await before.readyP;
    for (const [tz, current] of [[26, north], [27, south]]) {
      const original = decodeTerrainTile(await before.buildTerrain(88, tz));
      const changed = original.heights.findIndex((h, i) => h !== current.heights[i]);
      assert.equal(changed, -1, 'Wonju relief changed in tile 88,' + tz);
    }
  } finally {
    setSeoulHeroLandmarks(sites);
  }
  console.log('[PASS] 4d. Wonju ridge and road retain the original heights');
}
// One Pyeongchang ground tile straddles four z14 Terrarium images.
// Distinct plateaus expose stale cursor reuse across either image boundary.
{
  const [x, z] = xz(...z2ll(14, 14043, 6342));
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const p = new PNG({ width: 256, height: 256 });
    for (let k = 0; k < p.data.length; k += 4) p.data.set([130, 10 * i + 20 * j, 0, 255], k);
    pngs.set([14, 14042 + i, 6341 + j].join('/'), PNG.sync.write(p));
  }
  const a = Math.floor(x / 1000), b = Math.floor(z / 1000);
  const read = () => kr.buildTerrain(a, b);
  // A corrupt image must neither inherit the last good column nor
  // evict the three good neighbours when the failed image is retried.
  const fetchTile = globalThis.fetch, loaded = [];
  let broken = true;
  globalThis.fetch = async (url, options) => {
    const key = String(url).match(/14\/1404[23]\/634[12]\.png$/)?.[0];
    if (key) loaded.push(key);
    if (broken && key === '14/14043/6341.png') return new Response('broken');
    return fetchTile(url, options);
  };
  try {
    const partial = decodeTerrainTile(await read());
    assert.equal(kr.demWait(a, b), true);
    assert.equal(hAt(partial, x - 150, z - 150), 512);
    assert.equal(hAt(partial, x + 150, z + 150), 542);
    assert.ok(Math.abs(hAt(partial, x + 150, z - 150) - 512) > 1);
    broken = false;
    loaded.length = 0;
    const buf = await read(), t = decodeTerrainTile(buf);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      assert.equal(hAt(t, x + (i ? 150 : -150), z + (j ? 150 : -150)), 512 + 10 * i + 20 * j);
    }
    assert.equal(kr.demWait(a, b), false);
    assert.deepEqual(await read(), buf, 'same Pyeongchang relief after a warm rebuild');
    assert.deepEqual(loaded, ['14/14043/6341.png']);
  } finally {
    globalThis.fetch = fetchTile;
  }
}

// 5. wiring: the DEM box is widened by BUMP_M, the cut is applied after the OSM land use and water passes, at most BUMP_MAX
{
  const src = rd('public/app-ext/korea-stream.js');
  assert.ok(KS.BUMP_M >= (2 * KS.BUMP_R + KS.BUMP_S + KS.BUMP_H) * 20, 'margin covers the filter');
  assert.match(src, /tileLoop\(x0 - BUMP_M, z0 - BUMP_M, x1 \+ BUMP_M, z1 \+ BUMP_M, zm,/);
  const iCut = src.indexOf('heights[q] -= bumpD[q]'), iLand = src.indexOf('for (const m of mvts) for (const z of m.z) if (z.zk === 9)');
  assert.ok(iCut > iLand && iLand > 0, 'cut applied after the land use, water and tidal flat passes');
  assert.ok(KS.BUMP_MAX <= 40 && !KS.BUMP_COV.has(1) && !KS.BUMP_COV.has(2) && !KS.BUMP_COV.has(15), 'never on woods, parks or town trees');
  console.log('[PASS] 5. wiring: DEM box widened by BUMP_M, cut after land use and water, never on woods, parks or town trees');
}
console.log('=== KOREA DEM BUMP TESTS PASSED ===');
process.exit(0);
