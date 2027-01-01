// [BLDG-B] Hahoe folk village, Andong (gpu-a shots-1215-a hh0 to hh4: 0 people at 13 and 20 h, 0 lamps, pitch dark at 20 h)
//   node tests/regional-hahoe-village.mjs
//  1. public/npc/regional-crowd.js VISIT_SITES_MORE Hahoe: open 9 to 18 h (crowd lift, VISIT_CAP), floorAt gives each chunk net inside the
//     village dayN at the peak (scaled by VISIT_HOUR) while open, nightN from closing to VISIT_NIGHT_END, 0 after and outside;
//     Suncheonman (no floors) gets none; npc.js takes the floor
//  2. public/props/open-lamps.js VILLAGE_LAMPS: low lane lamps (3 m poles) inside the village circle, 5 or more within 80 m of each shot
//     point on the real chunks, none without the manifest origin (the old layout), none outside the circle
//  3. public/props/village-walks.json (scripts/bake-hill-walks.mjs --set village, OSM ODbL lanes): the bake reproduces it (raw file
//     present), one walk village-hahoe flagged plain, its lines in the circle and within 35 m of each shot point; promChains keeps the
//     plain flag; npc.js loads it (plain chains are no promenade chains); promenades.js does not (no promenade lamps or rails)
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
const SPOTS = [['hh0', 36.5390, 128.5180], ['hh1', 36.5398, 128.5172], ['hh2', 36.5383, 128.5188], ['hh3', 36.5395, 128.5192], ['hh4', 36.5385, 128.5168]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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

// 1
import * as RC from '../public/npc/regional-crowd.js';
const toXZ2 = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const C = RC.createRegionalCrowd({ markets: [], hours: [8, 16] }, toXZ2);
assert.deepEqual(RC.VISIT_SITES.map(s => s[0]), ['Suncheonman'], 'Suncheonman list unchanged');
const hz = RC.VISIT_SITES_MORE.find(s => s[0] === 'Hahoe');
assert.deepEqual(hz, ['Hahoe', 36.5394, 128.5175, 450, 9, 18, 40, 3]);
const byHour = (T, h) => { const t = (((h - 0.5) % 24) + 24) % 24, i = Math.floor(t), f = t - i; return T[i] * (1 - f) + T[(i + 1) % 24] * f; };
const fl = {};
for (const [id, x, z] of SPOTS) {
  assert.equal(C.at(x, z, 13, 1, 5).visit, 'Hahoe', `${id}: open at 13`);
  assert.equal(C.at(x, z, 20, 1, 5).visit, null, `${id}: closed at 20`);
  assert.equal(C.floorAt(x, z, 13, false), Math.round(40 * byHour(RC.VISIT_HOUR, 13) / Math.max(...RC.VISIT_HOUR)));
  assert.ok(C.floorAt(x, z, 13, false) >= 35 && C.floorAt(x, z, 13, true) > C.floorAt(x, z, 13, false));
  for (const h of [18, 20, 21.5]) assert.equal(C.floorAt(x, z, h), 3, `${id} ${h} h: residents and guests`);
  for (const h of [22, 23, 3, 8]) assert.equal(C.floorAt(x, z, h), 0, `${id} ${h} h: none`);
  fl[id] = [C.floorAt(x, z, 13), C.floorAt(x, z, 20)];
}
assert.equal(C.floorAt(...toXZ2(36.5480, 128.5180), 13), 0, '1 km off: none');
assert.equal(C.floorAt(...toXZ2(34.8870, 127.5090), 13), 0, 'Suncheonman: no floor');
assert.match(fs.readFileSync('public/npc/npc.js', 'utf8'), /regC\.floorAt\(c\.x, c\.z, h, wkEnd\)/, 'npc.js takes the floor');
console.log('[PASS] 1. visits and floors (13 h, 20 h): ' + JSON.stringify(fl));

// 2
const out = {};
for (const [id, x, z, TX, TZ] of SPOTS) {
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz)));
  const blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const inB = (px, pz) => bAt(px, pz).some(o => sp.isBldg(o) && sp.pip(px, pz, o.pts));
  const [vx, vz] = toXZ2(36.5394, 128.5175);
  const run = o => { let n80 = 0, low = 0; for (const q of [...built.values()].filter(q => Math.abs(q.tx - TX) <= 1 && Math.abs(q.tz - TZ) <= 1)) {
    const items = OL.place({ tx: q.tx, tz: q.tz, coll: q.coll, blds, bAt, rd, H: () => 0, cover, roads, ex: EXO, parks: PARKS, mk: MK, lit: LIT, O: o });
    for (const it of items) if (it.s[1] === 3) { low++; assert.ok(Math.hypot(it.x - vx, it.z - vz) <= 452, 'low lamps inside the village'); assert.ok(!inB(it.x, it.z), 'pole not in a building'); }
    n80 += OL.placeSteps.last.lamps.filter(l => Math.hypot(l.x - x, l.z - z) < 80).length; } return [n80, low]; };
  const [a, lowA] = run(manifest.origin), [b, lowB] = run(null);
  assert.equal(lowB, 0, `${id}: no low lamps without the origin`);
  assert.ok(a >= 5 && lowA >= 5, `${id}: lane lamps within 80 m ${a}`);
  out[id] = [b, a];
}
console.log('[PASS] 2. lamps within 80 m (before, after): ' + JSON.stringify(out));
// 3
const { spawnSync } = await import('node:child_process');
if (fs.existsSync('raw/osm/village-walks-korea.json')) {
  const bk = spawnSync(process.execPath, ['scripts/bake-hill-walks.mjs', '--set', 'village', '--check'], { encoding: 'utf8' });
  assert.equal(bk.status, 0, 'village-walks.json is what the bake makes: ' + bk.stdout.slice(-200));
}
const VW = JSON.parse(fs.readFileSync('public/props/village-walks.json', 'utf8'));
assert.ok(VW.estimated && /OpenStreetMap/.test(VW.source));
assert.deepEqual(VW.walks.map(w => [w.id, w.plain]), [['village-hahoe', 1]]);
const [cx, cz] = toXZ2(36.5394, 128.5175), VP = VW.walks[0].paths;
let vlen = 0;
for (const q of VP) for (let i = 0; i + 1 < q.length; i += 2) { assert.ok(Math.hypot(q[i] - cx, q[i + 1] - cz) <= 451); if (i) vlen += Math.hypot(q[i] - q[i - 2], q[i + 1] - q[i - 1]); }
assert.ok(VP.length >= 30 && vlen >= 5000, `lanes ${VP.length}, ${Math.round(vlen)} m`);
const sd = (x, z, a, b, c, d) => { const vx = c - a, vz = d - b, l = vx * vx + vz * vz, t = l ? Math.max(0, Math.min(1, ((x - a) * vx + (z - b) * vz) / l)) : 0; return Math.hypot(a + vx * t - x, b + vz * t - z); };
for (const [id, x, z] of SPOTS) { let d = 1e9; for (const q of VP) for (let i = 2; i + 1 < q.length; i += 2) d = Math.min(d, sd(x, z, q[i - 2], q[i - 1], q[i], q[i + 1])); assert.ok(d <= 35, `${id}: a lane within 35 m (${d.toFixed(1)})`); }
const pairs = q => { const o = []; for (let i = 0; i + 1 < q.length; i += 2) o.push([q[i], q[i + 1]]); return o; };
const [, x1, z1] = SPOTS[0], chv = RC.promChains(VP.map((q, i) => ({ P: pairs(q), water: 1, plain: 1 })), Math.floor(x1 / 500), Math.floor(z1 / 500), 500, () => true, () => 0);
assert.ok(chv.length >= 4 && chv.every(c => c.plain === 1 && !c.hill), `plain lane chains ${chv.length}`);
const npcS = fs.readFileSync('public/npc/npc.js', 'utf8');
assert.ok(npcS.includes("'props/village-walks.json'") && npcS.includes("pr: c.plain ? 0 : 1"), 'npc.js walks the lanes as plain chains');
assert.ok(!fs.readFileSync('public/props/promenades.js', 'utf8').includes('village-walks'), 'no promenade props on the lanes');
console.log(`[PASS] 3. village lanes: ${VP.length} lines, ${Math.round(vlen)} m, ${chv.length} chains in hh0's chunk`);
console.log('=== REGIONAL HAHOE VILLAGE TESTS PASSED ===');
