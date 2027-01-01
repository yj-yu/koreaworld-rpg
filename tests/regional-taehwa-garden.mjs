// [BLDG-B] Ulsan Taehwagang National Garden: visitors and walkers, no through traffic in the garden, park lamps (gpu-a shots-1215-h th0 to
// th4 near 35.5480,129.2980: 0 people within 80 m at all five spots, but 3 to 20 cars drove the garden's lanes, a 2-lane road across
// the lawn at th2; 2 to 47 lamps within 80 m, th2 nearly black at 20 h)
//   node tests/regional-taehwa-garden.mjs
//  1. public/props/park-walks.json (scripts/bake-hill-walks.mjs --set park, OSM relation 11313014 outline and walks): the bake reproduces
//     it (with the raw file); one area 'taehwa' (keep 2) of 4 rings, walks of 10 km or more inside it; every shot point inside the
//     outline with a walk within 45 m
//  2. car-free.js: an edge of class 3 or more inside the outline is car-free, one of class 2 is not, without the class no area rule;
//     no parked car inside; the downtown lines, rail yards, village lanes and Chungjang-ro answer as before
//  3. open-lamps.js park lamps: kind 'park' (SIZE_MORE 11 x 9 m, down to 0.3), the core pool; with the real chunks, ground and lit
//     lines at least 6 lamps within 80 m of every shot point (before: the counts printed), every park lamp inside the outline, out of
//     buildings and water and 8 m or more from the lines other layers light; bldg-d's garden-walks.json beds (1 m round) and paths
//     (2.7 m) kept clear (a stand-in file; with the real file when it is there), its paths replacing the park walks of its sites
//  4. regional-crowd.js: VISIT_SITES_MORE 'Taehwa garden' 9 to 19 h (dayN 96, nightN 36 to 22 h), PARK_WALKS attrW 1 at every shot point,
//     promenade chains on the walks; Hahoe and Seomun market unchanged; npc.js reads park-walks.json and garden-walks.json
//  5. traffic on the real regional roads, Wednesday 13:00 and 20:00, 40 s at th2 and th0: garden lane edges flagged, no car on one, no
//     vehicle inside the outline unless on an open edge (the class 2 roads at its edge)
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
import { decodeChunk } from '../src/chunk-format.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const SPOTS = [['th0', 35.5480, 129.2980], ['th1', 35.5488, 129.2972], ['th2', 35.5473, 129.2988], ['th3', 35.5485, 129.2992], ['th4', 35.5478, 129.2968]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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
const LIT = OL.litOf(['public/props/river-parks.json', 'public/traffic-ext/bike-paths.json', 'public/props/seafronts.json', 'public/props/promenades.json'].map(f => JSON.parse(fs.readFileSync(f, 'utf8'))));

const PW = JSON.parse(fs.readFileSync('public/props/park-walks.json', 'utf8'));
const inRing = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const inGarden = (x, z) => PW.areas[0].rings.some(g => inRing(x, z, g));
const sd = (x, z, a, b, c, d) => { const vx = c - a, vz = d - b, l = vx * vx + vz * vz, t = l ? Math.max(0, Math.min(1, ((x - a) * vx + (z - b) * vz) / l)) : 0; return Math.hypot(a + vx * t - x, b + vz * t - z); };
// 1
{
  const { spawnSync } = await import('node:child_process');
  if (fs.existsSync('raw/osm/park-walks-korea.json')) {
    const bk = spawnSync(process.execPath, ['scripts/bake-hill-walks.mjs', '--set', 'park', '--check'], { encoding: 'utf8' });
    assert.equal(bk.status, 0, 'park-walks.json is what the bake makes: ' + bk.stdout.slice(-200));
  }
  assert.ok(PW.estimated && /OpenStreetMap/.test(PW.source));
  assert.deepEqual(PW.areas.map(a => [a.id, a.keep, a.rings.length]), [['taehwa', 2, 4]]);
  assert.deepEqual(PW.walks.map(w => w.id), ['park-taehwa']);
  let m = 0; for (const q of PW.walks[0].paths) for (let i = 2; i + 1 < q.length; i += 2) { m += Math.hypot(q[i] - q[i - 2], q[i + 1] - q[i - 1]); assert.ok(inGarden(q[i], q[i + 1]) || PW.areas[0].rings.some(g => { let d = 1e9; for (let k = 2; k < g.length; k += 2) d = Math.min(d, sd(q[i], q[i + 1], g[k - 2], g[k - 1], g[k], g[k + 1])); return d < 0.5; }), 'walks inside the outline'); }
  assert.ok(m >= 10000, `walks ${Math.round(m)} m`);
  for (const [id, x, z] of SPOTS) { assert.ok(inGarden(x, z), `${id} inside the outline`); let d = 1e9; for (const q of PW.walks[0].paths) for (let i = 2; i + 1 < q.length; i += 2) d = Math.min(d, sd(x, z, q[i - 2], q[i - 1], q[i], q[i + 1])); assert.ok(d <= 45, `${id}: a walk within 45 m (${d.toFixed(1)})`); }
  console.log(`[PASS] 1. park-walks.json: 4 outline rings, ${PW.walks[0].paths.length} walks, ${Math.round(m)} m`);
}
// 2
const { createCarFree, loadCarFree } = await import('../public/traffic-ext/car-free.js');
const CF = await loadCarFree();
{
  const rj = f => JSON.parse(fs.readFileSync(f, 'utf8'));
  const A = [rj('public/traffic-ext/car-free.json'), rj('public/traffic-ext/rail-yards.json'), rj('public/props/village-walks.json'), rj('public/traffic-ext/car-free-more.json')], C0 = createCarFree(...A);
  assert.equal(CF.areas, 1); assert.equal(C0.areas, 0);
  const [x, z] = toXZ(35.5473, 129.2988), P = [x - 20, z, x + 20, z];
  assert.equal(CF.edgeCarFree(P, 4), 1); assert.equal(CF.edgeCarFree(P, 3), 1); assert.equal(CF.edgeCarFree(P, 2), 0); assert.equal(CF.edgeCarFree(P), 0);
  assert.equal(C0.edgeCarFree(P, 4), 0);
  for (const [id, sx, sz] of SPOTS) { assert.ok(CF.areaAt(sx, sz), id); assert.equal(CF.parkOk(sx, sz), false, `${id}: no parked car`); }
  for (const [la, lo] of [[37.87896, 127.72676], [36.63439, 127.48913], [35.9400, 126.9460], [35.8698, 128.5938], [36.5390, 128.5180], [35.14776, 126.91711], [35.5385, 129.3400]]) {
    const [px, pz] = toXZ(la, lo); assert.equal(CF.near(px, pz, 10), C0.near(px, pz, 10)); assert.equal(CF.parkOk(px, pz), C0.parkOk(px, pz)); assert.equal(CF.edgeCarFree([px - 20, pz, px + 20, pz], 4), C0.edgeCarFree([px - 20, pz, px + 20, pz], 4));
  }
  console.log('[PASS] 2. car-free garden area: class 3+ edges inside the outline, class 2 open, no parking; other places unchanged');
}
// 3
{
  assert.deepEqual(OL.SIZE_MORE, { park: [11, 9] });
  const flat = () => 5, slope = (x, z) => 5 + 0.105 * x, it = k => ({ x: 0, z: 0, yaw: 0.3, k });
  assert.deepEqual([OL.poolAt(flat, it('park')).sx, OL.poolAt(flat, it('park')).sz], [11, 9]);
  assert.ok(Math.abs(OL.poolAt(slope, it('park')).sx - 3.3) < 1e-9, 'the park pool shrinks to 0.3');
  const src = fs.readFileSync('public/props/open-lamps.js', 'utf8');
  assert.match(src, /it\.k === 'park' && pools\.count < LMAX\) pools\.setMatrixAt\(pools\.count\+\+, [^\n]*VIL_IN/, 'the park core pool');
  assert.match(src, /get\('\.\/park-walks\.json'\), get\('\.\/garden-walks\.json'\)/, 'create loads the garden data');
  const G = OL.gardenOf([PW, null]);
  // bldg-d stand-in: a 30 x 30 m bed and a garden path through each shot point
  const STAND = { sites: { taehwa: { w: SPOTS.map(([, x, z]) => [0, x - 40, z + 6, x + 40, z + 6]), f: SPOTS.map(([, x, z]) => [2, x - 15, z - 15, x + 15, z - 15, x + 15, z + 15, x - 15, z + 15]) } } };
  const GS = OL.gardenOf([PW, STAND]);
  // bldg-d's file when it is there (its paths replace the park walks; beds and bamboo kept clear)
  const GDF = 'public/props/garden-walks.json', GD = fs.existsSync(GDF) ? JSON.parse(fs.readFileSync(GDF, 'utf8')) : null, GR = GD ? OL.gardenOf([PW, GD]) : null;
  const GDT = GD?.sites?.taehwa, gdF = (GDT?.f || []).map(r => r.slice(1)), gdW = (GDT?.w || []).map(r => r.slice(1));
  const nearL = (x, z, P, d) => { for (let i = 2; i + 1 < P.length; i += 2) if (sd(x, z, P[i - 2], P[i - 1], P[i], P[i + 1]) < d) return true; return false; };
  const out = {};
  for (const [id, x, z, TX, TZ] of SPOTS) {
    const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz)));
    const blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
    const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
    const inB = (px, pz) => bAt(px, pz).some(o => sp.isBldg(o) && sp.pip(px, pz, o.pts));
    const run = garden => { const L = []; for (const q of [...built.values()].filter(q => Math.abs(q.tx - TX) <= 1 && Math.abs(q.tz - TZ) <= 1)) {
      OL.place({ tx: q.tx, tz: q.tz, coll: q.coll, blds, bAt, rd, H: () => 0, cover, roads, ex: EXO, parks: PARKS, mk: MK, lit: LIT, O: manifest.origin, garden });
      L.push(...OL.placeSteps.last.lamps); } return L; };
    const b = run(null), a = run(G), s = run(GS), r = GR ? run(GR) : null;
    if (r) {
      for (const l of r.filter(l => l.k === 'park')) { assert.ok(!gdF.some(P => inRing(l.x, l.z, P) || nearL(l.x, l.z, [...P, P[0], P[1]], 0.99)), `${id}: park lamp in a garden bed`); assert.ok(!gdW.some(P => nearL(l.x, l.z, P, 2.69)), `${id}: park lamp on a garden path`); }
      assert.ok(r.filter(l => Math.hypot(l.x - x, l.z - z) < 80).length >= 6, `${id}: lamps within 80 m with garden-walks.json`);
    }
    for (const l of a.filter(l => l.k === 'park')) { assert.ok(inGarden(l.x, l.z), 'park lamp inside the outline'); assert.ok(!inB(l.x, l.z), 'not in a building'); assert.notEqual(cover(l.x, l.z), 3, 'not in water'); }
    for (const l of s.filter(l => l.k === 'park')) for (const [, px, pz] of SPOTS) { assert.ok(!(Math.abs(l.x - px) < 16 && Math.abs(l.z - pz) < 16), 'not in a bed'); assert.ok(!(Math.abs(l.z - (pz + 6)) < 2.7 && Math.abs(l.x - px) <= 40), 'off a garden path'); }
    const n80 = L => L.filter(l => Math.hypot(l.x - x, l.z - z) < 80).length;
    out[id] = [n80(b), n80(a), a.filter(l => l.k === 'park').length, ...(r ? [n80(r)] : [])];
    assert.ok(n80(a) >= 6, `${id}: lamps within 80 m ${n80(b)} -> ${n80(a)}`);
  }
  console.log(`[PASS] 3. park lamps within 80 m (before, after, park lamps in the 9 chunks${GR ? ', with garden-walks.json' : ''}): ` + JSON.stringify(out));
}
// 4
{
  const RC = await import('../public/npc/regional-crowd.js');
  const C = RC.createRegionalCrowd({ markets: [], hours: [8, 16] }, (la, lo) => toXZ(la, lo));
  assert.deepEqual(RC.VISIT_SITES_MORE.find(s => s[0] === 'Hahoe'), ['Hahoe', 36.5394, 128.5175, 450, 9, 18, 40, 3]);
  assert.deepEqual(RC.VISIT_SITES_MORE.find(s => s[0] === 'Seomun market'), ['Seomun market', 35.8694, 128.5805, 400, 9, 19, 24, 0]);
  assert.deepEqual(RC.VISIT_SITES_MORE.find(s => s[0] === 'Taehwa garden'), ['Taehwa garden', 35.5485, 129.2975, 700, 9, 19, 96, 36]);
  assert.deepEqual(RC.PARK_WALKS.find(s => s[0] === 'Taehwa garden'), ['Taehwa garden', 35.5480, 129.2980, 450]);
  const fl = {};
  for (const [id, x, z] of SPOTS) {
    assert.equal(C.at(x, z, 13, 1, 3).visit, 'Taehwa garden'); assert.equal(C.at(x, z, 20, 1, 3).visit, null);
    assert.ok(C.floorAt(x, z, 13) >= 85, `${id}: day floor`); assert.equal(C.floorAt(x, z, 20), 36); assert.equal(C.floorAt(x, z, 23), 0);
    assert.equal(RC.attrW(x, z, O), 1);
    fl[id] = [C.floorAt(x, z, 13), C.floorAt(x, z, 20)];
  }
  const pairs = q => { const o = []; for (let i = 0; i + 1 < q.length; i += 2) o.push([q[i], q[i + 1]]); return o; };
  const [, x2, z2] = SPOTS[2], ch = RC.promChains(PW.walks[0].paths.map(q => ({ P: pairs(q), water: 1 })), Math.floor(x2 / 500), Math.floor(z2 / 500), 500, () => true, () => 0);
  assert.ok(ch.length >= 6, `walk chains in th2's chunk ${ch.length}`);
  const ns = fs.readFileSync('public/npc/npc.js', 'utf8');
  assert.ok(ns.includes("'props/park-walks.json', 'props/garden-walks.json'") && ns.includes('...(pkw?.walks || [])') && ns.includes('gdw?.sites') && ns.includes('...gWalks]'), 'npc.js walks the park and garden walks');
  console.log(`[PASS] 4. visits 9 to 19 h, floors (13 h, 20 h) ${JSON.stringify(fl)}; ${ch.length} walk chains in th2's chunk`);
}
// 5) traffic on the real regional roads
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
const TM = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
setTrafficMeta(TM);
await loadTrafficPack('models/traffic-pack.fmb');
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const chunksAt = async (X, Z, R = 3) => {
  const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), m = new Map();
  for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw); m.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
  return m;
};
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
async function run(la, lo, secs, hour, wd) {
  const [X, Z] = toXZ(la, lo), full = await chunksAt(X, Z);
  const streamer = { get committedCount() { return 1; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  globalThis.__game = { env: { tod: hour < 6 || hour >= 20 ? 'night' : 'noon' }, hour, weekday: wd };
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals; T.onTeleport(st.pos);
  const checked = new Set();
  const S = { areaOnly: 0, in150: 0, along: 0, flagged: 0, carOnCf: 0, busOnCf: 0, onCf: 0, eye: 0, seen: 0, live: 0, samples: [] };
  for (let f = 0; f < secs * 10; f++) {
    T.update(0.1, st.pos, null, null);
    if (f % 10 === 0) await new Promise(r => setTimeout(r, 5));
    if (f < 100 || f % 20) continue;
    const live = T.graph.edges.filter(e => e.kr && !e.dead && e.pts?.length >= 4);
    S.live = Math.max(S.live, live.length);
    // an edge along a car-free line (by the module's own rule) that is not flagged; flagged edges near the shot
    for (const e of live) if (Math.hypot(e.mx - X, e.mz - Z) < 400) {
      // Check the attached graph, including lanes which change classification
      // only when the actual road class is passed to the park outline rule.
      const expected = CF.edgeCarFree(e.pts, e.c);
      if (!checked.has(e)) {
        checked.add(e);
        assert.equal(e.cf, expected, `garden edge ${e.id}, class ${e.c}`);
        if (expected && !CF.edgeCarFree(e.pts)) S.areaOnly++;
      }
      if (expected && !e.cf) S.along++;
      if (e.cf) S.flagged++;
    }
    for (const a of T.agents) if (a.active && a.edge?.cf) a.isBus ? S.busOnCf++ : S.carOnCf++;
    const onLive = (x, z) => live.some(e => { if (e.cf) return false; for (let i = 0; i + 3 < e.pts.length; i += 2) if (segD(x, z, e.pts[i], e.pts[i + 1], e.pts[i + 2], e.pts[i + 3]) < (e.w || 6) / 2 + 1) return true; return false; });
    scene.traverse(o => {
      // vehicle meshes only (not the signal poles, lamps, road signs, debris or bus doors)
      // (buses keep their routes along car-free streets: bus meshes left out)
      if (!o.isInstancedMesh || !/^traffic-/.test(o.name) || /^traffic-(light|road-signs)/.test(o.name) || /Bus|coach/.test(o.name)) return;
      const M = o.instanceMatrix.array;
      for (let i = 0; i < o.count; i++) {
        const x = M[i * 16 + 12], y = M[i * 16 + 13], z = M[i * 16 + 14];
        if (y < -1000 || M[i * 16] === 0 && M[i * 16 + 2] === 0 || Math.hypot(x - X, z - Z) > 250) continue;
        S.seen++;
        if (Math.hypot(x - X, z - Z) < 150) S.in150++;
        if (Math.hypot(x - X, z - Z) < 8 && !onLive(x, z)) { S.eye++; if ((S.eyeS ||= []).length < 4) S.eyeS.push([o.name, +x.toFixed(1), +z.toFixed(1), +Math.hypot(x - X, z - Z).toFixed(1), +y.toFixed(1)]); }
        if (inGarden(x, z) && !onLive(x, z)) { S.onCf++; if (S.samples.length < 5) S.samples.push([o.name, Math.round(x), Math.round(z)]); }
      }
    });
  }
  S.T = T; S.X = X; S.Z = Z;
  return S;
}
const res = [];
for (const [id, la, lo] of [['th2', 35.5473, 129.2988], ['th0', 35.5480, 129.2980]]) for (const h of [13, 20]) {
  const S = await run(la, lo, 40, h, 3);
  console.log(`[info] ${id} Wed ${h}:00: ${S.live} live edges, ${S.areaOnly} class-dependent, ${S.flagged} flagged near (${S.along} car-free unflagged), cars on flagged ${S.carOnCf} (buses ${S.busOnCf}), vehicle samples in 150 m ${S.in150}, in 250 m ${S.seen}, in the garden off open edges ${S.onCf} ${JSON.stringify(S.samples)}`);
  res.push([id + ' ' + h, S]);
}
for (const [id, S] of res) {
  assert.ok(S.areaOnly > 0, `${id}: traffic flags garden lanes by road class`);
  assert.ok(S.flagged > 0 && S.along === 0, `${id}: garden lane edges flagged (${S.flagged}, ${S.along} not)`);
  assert.equal(S.carOnCf, 0, `${id}: no car on a garden lane edge`);
  assert.equal(S.onCf, 0, `${id}: no vehicle inside the garden off an open edge`);
}
console.log(`[PASS] 5. traffic: ${res.map(([n, S]) => `${n} ${S.flagged} garden edges car-free, ${S.in150} vehicle samples within 150 m`).join('; ')}`);
for (const [, S] of res) S.T.dispose?.();
console.log('=== REGIONAL TAEHWA GARDEN TESTS PASSED ===');
process.exit(0);
