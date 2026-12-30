// [BLDG-B] gpu-a shots-1213-v Songdo 4 (37.3900,126.6380 paved slab, 37.3930,126.6370 park) and Dunsan 5 (36.3510,127.3840 lot and plaza):
//   lamps only along the big roads, park and slab blocks pitch dark at 19 h. public/props/open-lamps.js (estimate) lights open hard ground
//   (paving within 60 m of a building, plazas, satellite parking lots) that no other layer takes, and paths through park ground.
//  1. real Songdo and Dunsan chunks (offline tiles): lamps within 60 m of both shot points; every lamp foot outside buildings and 0.3 m
//     from roads, lamps 16 m apart, 10 m or more from block-yards lamps (also at a block-yards site in Ulsan Samsan), outside the station / lot / rest area circles; same input, same
//     layout. (Park paths come from the vector tiles, which node has not: part 2.)
//  2. synthetic park (cover 2) with a footway: lamps every 25 m beside it, none on farmland (11) or forest (1), none 8 m from a class <= 5
//     road or from a line another layer lights, none without buildings around; a way split at the chunk edge gives the same lamps
//  3. runtime: dark by day, heads and pools at night with the street lamp pool material; Seoul chunks get nothing; dispose
//  4. wired into the street props bundle after block-yards (aptNumbers.life x 6)
// Run: node tests/regional-open-lamps.mjs
import { regionalRoadQueries } from './lib/regional-road-queries.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const SPOTS = [['songdo-4', 37.3900, 126.6380], ['dunsan-5', 36.3510, 127.3840], ['ulsan-yards', 35.5385, 129.3400]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
const SITES = SPOTS.map(([id, , , tx, tz]) => [id, tx, tz]);
const origFetch = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/'); if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 }); };
const raws = new Map();
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
  for (const [, TX, TZ] of SITES) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const k = (TX + dx) + ',' + (TZ + dz); assert.ok(!manifest.chunks[k]); if (!raws.has(k)) raws.set(k, { tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw }); }
} finally { globalThis.fetch = origFetch; }
let last, rr; const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = new Map();
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } }); await ready;
  for (const [k, r] of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); built.set(k, { ...r, coll: last.coll, roads: last.roadSegs, shop: last.shop }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, ring: sp.ring, hash: sp.hash };
const cc = new ChunkCollider(); for (const [k, c] of built) cc.setChunk(k, c.coll);




// 지형 덮개(런타임 buildTerrain, 오프라인 자료): 1 km 타일을 미리 지어 동기 조회
const ROOT = process.cwd(), f1 = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url); if (!/^https?:/.test(s)) { const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } } return new Response(null, { status: 404 }); };
const krT = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await krT.readyP;
const TT = new Map();
for (const [, , , TX, TZ] of SPOTS) for (let a = Math.floor((TX * 500 - 60) / 1000); a <= Math.floor((TX * 500 + 560) / 1000); a++) for (let b = Math.floor((TZ * 500 - 60) / 1000); b <= Math.floor((TZ * 500 + 560) / 1000); b++) if (!TT.has(a + ',' + b)) TT.set(a + ',' + b, decodeTerrainTile(await krT.buildTerrain(a, b, undefined, false), 1));
globalThis.fetch = f1;
const cover = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); return t ? t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)] : 0; };

const BY = (await import('../public/props/block-yards.js')).make(L);
const OL = (await import('../public/props/open-lamps.js')).make(L);
const EXO = OL.exOf(['public/props-ext/ktx-stations.json', 'public/data/lot-gates.json', 'public/props/rest-areas.json'].map(f => JSON.parse(fs.readFileSync(f, 'utf8'))));
const MK = BY.lotCircles({ manifest }).map(([x, z, r]) => ({ x, z, r }));
const PARKS = BY.parksOf((await import('../public/props/small-parks-data.js')).SMALL_PARKS);
// Each of the four source formats contributes independent polylines.
// A shared buffer must neither join adjacent paths nor round away the
// sub-metre coordinates that decide the exact eight-metre cutoff.
{
  const river = [-120, -50, -48, -50];
  const lit = OL.litOf([
    { rivers: [{ paths: [{ pts: river }, { pts: [48, -50, 120, -50] }] }] },
    { rivers: [{ paths: [[-50, 10, -50, 10]] }] },
    { fronts: [{ paths: [[100, 150, 250, 150]] }] },
    { beaches: [{ paths: [[400000.005, 2000, 400000.005, 2100]] }] }
  ]);
  river.fill(0);
  assert.ok(lit(-100, -50, 8));
  assert.ok(lit(-47, -50, 8));
  assert.ok(!lit(0, -50, 8), 'no bridge between two rivers');
  assert.ok(!lit(-50, 18, 8));
  assert.ok(lit(-50, 17.99, 8), 'zero-length segment');
  assert.ok(lit(200, 143, 8), 'middle of a segment spanning several cells');
  assert.ok(lit(400008.003, 2050, 8));
  assert.ok(!lit(400008.006, 2050, 8));
  assert.ok(!OL.litOf([])(0, 0, 8));
}

const LIT = OL.litOf(['public/props/river-parks.json', 'public/traffic-ext/bike-paths.json', 'public/props/seafronts.json', 'public/props/promenades.json'].map(f => JSON.parse(fs.readFileSync(f, 'utf8'))));
const res = {};
// 1
for (const [id, x, z, TX, TZ] of SPOTS) {
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz)));
  const c = built.get(TX + ',' + TZ), blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const inB = (px, pz) => bAt(px, pz).some(o => sp.isBldg(o) && sp.pip(px, pz, o.pts));
  const ctx = { tx: TX, tz: TZ, coll: c.coll, blds, bAt, rd, H: () => 0, cover, roads, ex: EXO, parks: PARKS, mk: MK, lit: LIT };
  const items = OL.place(ctx), R = OL.placeSteps.last;
  assert.equal(JSON.stringify(OL.place(ctx)), JSON.stringify(items), `${id}: same input, same layout`);
  // the shot point is lit: lamps of this layer and of block-yards.js (since ed7d40564 it takes the Songdo lots as yards) within 60 m
  const by0 = BY.place({ ...ctx, ex: [...EXO, ...MK.map(m => [m.x, m.z, m.r])] }).filter(it => it.lh);
  const near = R.lamps.filter(l => Math.hypot(l.x - x, l.z - z) < 60).length + by0.filter(b => Math.hypot(b.x - x, b.z - z) < 60).length;
  if (id !== 'ulsan-yards') assert.ok(near >= 3, `${id}: lamps within 60 m of the shot point, this layer and block-yards (${near})`);
  assert.equal(items.filter(it => it.lh).length, R.lamps.length, `${id}: one head per lamp`);
  for (const l of R.lamps) {
    assert.ok(Math.floor(l.x / CHUNK_SIZE) === TX && Math.floor(l.z / CHUNK_SIZE) === TZ, `${id}: lamp in its own chunk`);
    assert.ok(!inB(l.x, l.z) && !rd(l.x, l.z, 0.3, 9, 0, 1), `${id}: lamp foot outside buildings and roads`);
    assert.ok(!EXO.some(([a, b, r]) => Math.hypot(l.x - a, l.z - b) < r), `${id}: lamp outside station, lot and rest area circles`);
  }
  let gap = Infinity; for (let i = 0; i < R.lamps.length; i++) for (let j = i + 1; j < R.lamps.length; j++) gap = Math.min(gap, Math.hypot(R.lamps[i].x - R.lamps[j].x, R.lamps[i].z - R.lamps[j].z));
  assert.ok(gap >= 16 - 1e-6, `${id}: lamps 16 m apart (${gap.toFixed(1)})`);
  const by = BY.place({ ...ctx, ex: [...EXO, ...MK.map(m => [m.x, m.z, m.r])] }).filter(it => it.lh);
  const byD = Math.min(Infinity, ...R.lamps.flatMap(l => by.map(b => Math.hypot(l.x - b.x, l.z - b.z))));
  assert.ok(byD >= 10, `${id}: clear of block-yards lamps (${byD.toFixed(1)} m)`);
  if (id === 'ulsan-yards') assert.ok(by.length >= 10, `${id}: block-yards lights this chunk (${by.length}), so the check above is real`);
  res[id] = { lamps: R.lamps.length, plaza: R.plaza, path: R.path, within60: near, blockYardLamps: by.length, nearestBlockYardLamp: +byD.toFixed(0) };
}
console.log('[PASS] 1. Songdo 4 and Dunsan 5: lamps on the dark open ground', JSON.stringify(res));
// 2. synthetic chunk 100,100: park x 50000..50300 (cover 2), farmland beyond 50300 (11), forest z > 50400 (1); a footway along z = 50200
{
  const TX = 100, TZ = 100, X0 = TX * 500, Z0 = TZ * 500;
  const cov = (x, z) => (z > Z0 + 400 ? 1 : x < X0 + 300 ? 2 : 11);
  const bl = [];
  for (let i = 0; i < 6; i++) { const bx = X0 + 40 + i * 60, bz = Z0 + 40, pts = [bx, bz, bx + 12, bz, bx + 12, bz + 12, bx, bz + 12]; bl.push({ k: 1, pts, x0: bx, z0: bz, x1: bx + 12, z1: bz + 12 }); }
  const bAt = sp.gridIndex(bl, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  assert.ok(bl.every(b => sp.isBldg(b)), 'synthetic buildings count as buildings');
  const way = { c: 7, w: 2.6, pts: [[X0 + 5, Z0 + 200], [X0 + 495, Z0 + 200]] };
  const trail = { c: 7, w: 2.6, pts: [[X0 + 100, Z0 + 420], [X0 + 250, Z0 + 420]] };
  const run2 = (roads, lit = null, bls = bl, yardExclusions, formerBuildings = []) => {
    const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bA = bls === bl ? bAt : sp.gridIndex(bls, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
    OL.place({ tx: TX, tz: TZ, coll: bls, blds: bls, bAt: bA, rd, H: () => 0, cover: cov, roads, ex: [], parks: [], mk: [], lit, yardExclusions, formerBuildings });
    return OL.placeSteps.last.lamps.filter(l => l.k === 'path');
  };
  const P = run2([way, trail]);
  assert.ok(P.length >= 9, `lamps along the park footway (${P.length})`);
  // A near model can replace the path with a stair. Keep the other lamps
  // at the same stations outside the projected landmark footprint.
  const { x, z } = P[3];
  const stairs = new Float64Array([x-9, z-9, x+9, z-9, x+9, z+9, x-9, z+9]);
  const kept = run2([way, trail], null, bl, [stairs]);
  assert.deepEqual(kept, P.filter(l => l.x !== x));
  for (const l of P) {
    assert.ok(cov(l.x, l.z) === 2, `path lamps on park ground only (${l.x - X0}, ${l.z - Z0})`);
    assert.ok(Math.abs(l.z - (Z0 + 200) - 2.0) < 1e-6, 'beside the way, half width + 0.7 m to its left');
  }
  const xs = P.map(l => l.x).sort((a, b) => a - b);
  for (let i = 1; i < xs.length; i++) assert.ok(Math.abs(xs[i] - xs[i - 1] - 25) < 1e-6, 'every 25 m');
  for (const s of xs) assert.ok(Math.abs(((s % 25) + 25) % 25) < 1e-6, 'stations on the world 25 m projection');
  // split at x = 50150 (as at a chunk edge): same lamps
  const split = run2([{ ...way, pts: [way.pts[0], [X0 + 150, Z0 + 200]] }, { ...way, pts: [[X0 + 150, Z0 + 200], way.pts[1]] }, trail]);
  assert.equal(JSON.stringify(split.map(l => [l.x, l.z])), JSON.stringify(P.map(l => [l.x, l.z])), 'a way split in two gives the same lamps');
  // A landmark replaces all six standard buildings. The park paths
  // still use the surrounding building count even across the boundary.
  const former = bl.map(b => ({ tx: TX, tz: TZ, pts: b.pts, h: 12 }));
  assert.deepEqual(run2([way, trail], null, [], [stairs], former), kept);
  assert.deepEqual(run2([way, trail], null, [], [stairs], former.map(b => ({ ...b, tx: TX - 1 }))), kept);
  assert.deepEqual(run2([way, trail], null, [], [stairs], former.map(b => ({ ...b, tx: TX - 2 }))), []);
  // Retain the original wall distances on a paved forecourt too.
  const road = { c: 3, w: 9, pts: [[X0, Z0 + 144], [X0 + 350, Z0 + 144]] };
  const plaza = (walls, formerBuildings) => {
    const rd = sp.run(sp.roadIndex([road], 9, undefined, 0.3));
    const index = sp.gridIndex(walls, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
    const cover = (x, z) => x < X0 + 340 && z < Z0 + 140 ? 6 : 11;
    OL.place({ tx: TX, tz: TZ, coll: walls, blds: walls, bAt: index, rd, H: () => 0, cover, roads: [road], formerBuildings });
    return OL.placeSteps.last.lamps;
  };
  const litPlaza = plaza(bl, []);
  assert.ok(litPlaza.length > 0);
  assert.deepEqual(plaza([], former), litPlaza, 'preserve the plaza grid after a replacement');
  // a street (class 3) 6 m beside the footway: its stretch stays to the street lamps
  const st = run2([way, trail, { c: 3, w: 10, pts: [[X0 + 100, Z0 + 193], [X0 + 200, Z0 + 193]] }]);
  assert.ok(st.length < P.length && st.every(l => l.x < X0 + 100 - 8 || l.x > X0 + 200 + 8 || Math.abs(l.z - (Z0 + 193)) > 13), `none within 8 m of a class <= 5 road (${st.length} of ${P.length})`);
  // a line another layer lights (river park, promenade) along the footway
  const lit = OL.litOf([{ rivers: [{ paths: [{ pts: [X0, Z0 + 203, X0 + 120, Z0 + 203] }] }] }, null, null, null]);
  const lt = run2([way, trail], lit);
  assert.ok(lt.length < P.length && lt.every(l => l.x > X0 + 120 + 6), `none along a lit line (${lt.length} of ${P.length})`);
  assert.equal(run2([way, trail], null, []).length, 0, 'none in a park without buildings around');
}
console.log('[PASS] 2. park paths: park ground only, every 25 m, seam-stable, clear of roads and lit lines');
// 3. runtime (Dunsan 5 chunk; Songdo 4 is block-yards' since ed7d40564)
{
  const [, x, z] = SPOTS[1];
  const coll = new ChunkCollider(); for (const [k, c] of built) coll.setChunk(k, c.coll);
  const glow = { value: 0 };
  const streamer = { root: { children: [] }, mats: {}, committedCount: 1, hasTerrainAt: () => true, ...regionalRoadQueries(built) };
  const scene = new THREE.Scene(), pools = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uGlow: glow } }));
  pools.name = 'streetlight-pools'; scene.add(pools);
  const mk = o => OL.create({ scene, streamer, coll, isLowSpec: () => false, heightAt: () => 0, coverAt: cover, openLampsEx: EXO, openLampsParks: PARKS, openLampsLit: LIT, ...o });
  const layer = mk({ manifest: { origin: O, chunks: {} } }), p = { x, y: 0, z };
  for (let f = 0; f < 6000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
  assert.ok(layer.mesh.count >= 30, `runtime draws lamps (${layer.mesh.count} boxes)`);
  assert.ok(!layer.heads.visible, 'heads dark by day');
  glow.value = 1; layer.update(1 / 60, p);
  assert.ok(layer.heads.visible && layer.heads.count >= 10 && layer.pools?.visible && layer.pools.count >= 10, `night lamps (${layer.heads.count} heads, ${layer.pools?.count} pools)`);
  assert.equal(layer.pools.material, pools.material, 'pools share the street lamp pool material');
  res.runtime = { boxes: layer.mesh.count, heads: layer.heads.count, pools: layer.pools.count };
  layer.dispose();
  assert.ok(!scene.getObjectByName('open-lamp-heads') && !scene.getObjectByName('open-lamp-pools'), 'disposed');
  // Seoul: every chunk in the manifest
  const all = {}; for (const k of built.keys()) all[k] = 1;
  const seoul = mk({ manifest: { origin: O, chunks: all } });
  for (let f = 0; f < 2000 && (f < 10 || seoul.busy); f++) { seoul.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
  assert.equal(seoul.mesh.count, 0, 'nothing in Seoul chunks');
  seoul.dispose();
}
console.log('[PASS] 3. runtime night layer', JSON.stringify(res.runtime));
// 4
const bundle = fs.readFileSync('src/street-props-bundle.js', 'utf8');
assert.match(bundle, /both\(ext\(o, 'block-yards\.js'\), ext\(o, 'open-lamps\.js'\)\)/, 'loaded after block-yards in the aptNumbers chain');
console.log('[PASS] 4. bundle wiring');
console.log('=== REGIONAL OPEN LAMPS TESTS PASSED ===');
process.exit(0);
