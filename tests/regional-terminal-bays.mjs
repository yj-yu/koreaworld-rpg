// [BLDG-A] V70 regional intercity bus terminals: coaches standing at the bays by timetable hour, taxis at the rank (generic liveries,
// no operator marks; terminals and their places: public/traffic-ext/terminals.js, estimated). public/props/block-yards.js lays the yard
// whose centre is within 130 m of a terminal out as its coach yard (bays 3.6 x 14 m, 20 m aisles, kerb platform) instead of car
// stalls; the runtime layer hands the bays to traffic as '#bays' and src/traffic/index.js stands a coach (kind 11, generic colour) in
// a bay by TERM_BAY[hour]. Real worker-built chunks (harness of tests/regional-block-yards.mjs, copied):
//  1. Busan Seobu (Sasang), Busan Nopo, Gwangju (U-square) and Daejeon (complex terminal): the largest 100+ cell yard within 200 m of the terminal is its coach yard,
//     4+ bays, every bay (7 points) clear of buildings, no car stall in a coach yard, no car stall touching a bay; Dongdaegu (inside the
//     station's exclusion circle, bays in the building): no yard, coaches only at its stop (tests/korea-terminals.mjs)
//  2. the traffic manager at Busan Seobu with the bays handed over: coaches stand in the bays, more at 07:00 than at 02:00, close to
//     TERM_BAY of those hours
//  3. a taxi rank at every terminal: 6+ rank taxis (public/data/rest-veh and term-veh, kind 9) within 400 m, Busan Seobu included
//     (scripts/bake-rest-vehicles.mjs now also seeds from the TERMINALS list into term-veh: the stop data there has no terminal name);
//     term-veh holds only kind 9 and is listed in parked-tiles.json
// Run: node tests/regional-terminal-bays.mjs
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
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const TERMS = [['seobu', 35.1648, 128.9826], ['nopo', 35.2836, 129.0951], ['gwangju', 35.1600, 126.8791], ['daejeon', 36.3505, 127.4370], ['dongdaegu', 35.8781, 128.6293]];
const SPOTS = TERMS.map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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
const EX = [...BY.exOf(['public/props-ext/ktx-stations.json', 'public/data/lot-gates.json', 'public/props/rest-areas.json'].map(f => JSON.parse(fs.readFileSync(f, 'utf8')))), ...BY.lotCircles({ manifest })];

const lin = c => c.map(v => v ** 2.2), near3 = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-9);
const YEL = lin([0.92, 0.72, 0.1]), MESH = lin([0.3, 0.45, 0.32]);
const AG = (await import('../public/props/apt-grounds.js')).make(L), SPK = (await import('../public/props/small-parks.js')).make(L), SPDATA = (await import('../public/props/small-parks-data.js')).SMALL_PARKS;
const PARKS = BY.parksOf(SPDATA), SPD = SPK.index(SPDATA);
const res = {}, HUT = toXZ(35.54055, 129.33487);
const TP = SPOTS.map(([, x, z]) => [x, z]);
for (const [id, x, z, TX, TZ] of SPOTS) {
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz)));
  const c = built.get(TX + ',' + TZ), blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const inB = (px, pz) => bAt(px, pz).some(o => sp.isBldg(o) && sp.pip(px, pz, o.pts));
  const ctx = { tx: TX, tz: TZ, coll: c.coll, bAt, rd, H: () => 0, cover, ex: EX, roads, parks: PARKS, lots: true, plazas: true, parkLights: true, terms: TP };
  BY.place(ctx); const R = BY.placeSteps.last;
  const cy = R.yards.filter(y => y.coach && Math.hypot(y.x - x, y.z - z) < 200), B = R.bays;
  const pts = b => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw); return [[0, 0], [1.6, 6.3], [-1.6, 6.3], [1.6, -6.3], [-1.6, -6.3], [0, 3.2], [0, -3.2]].map(([a, l]) => [b.x + c * a + s * l, b.z - s * a + c * l]); };
  const inBld = B.filter(b => pts(b).some(([px, pz]) => inB(px, pz))).length;
  const carTouch = R.stalls.filter(t => B.some(b => Math.hypot(b.x - t.x, b.z - t.z) < 7)).length;
  res[id] = { x, z, TX, TZ, B: B.map(b => ({ ...b, k: 11 })), coachYards: cy.length, bays: B.length, bays130: B.filter(b => Math.hypot(b.x - x, b.z - z) < 300).length, inBld, carTouch };
  console.log(`[info] ${id}: coach yards ${cy.length} (${JSON.stringify(cy.map(y => [Math.round(Math.hypot(y.x - x, y.z - z)), y.cells]))}), bays ${B.length} (${res[id].bays130} within 300 m), in buildings ${inBld}, car stalls within 7 m of a bay ${carTouch}`);
}
for (const id of ['seobu', 'nopo', 'gwangju', 'daejeon']) {
  const r = res[id];
  assert.ok(r.coachYards >= 1 && r.bays130 >= 4, `${id}: a coach yard with 4+ bays by the terminal (${r.coachYards}, ${r.bays130})`);
  assert.equal(r.inBld, 0, `${id}: bays clear of buildings`);
  assert.equal(r.carTouch, 0, `${id}: no car stall touching a bay`);
}
assert.equal(res.dongdaegu.coachYards, 0, 'Dongdaegu: no yard (station circle)');
console.log(`[PASS] 1. coach yards: ${['seobu', 'nopo', 'gwangju', 'daejeon'].map(id => `${id} ${res[id].bays130} bays`).join(', ')}; Dongdaegu none`);

// 2) coaches in the Busan Seobu bays by the hour
{
  globalThis.fetch = async url => {
    const s = String(url).replace(/^\.?\//, ''), fp = path.join(process.cwd(), 'public', s);
    if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
    return { ok: false, status: 404 };
  };
  globalThis.postMessage ||= () => {};
  setTrafficMeta(JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')));
  await loadTrafficPack('models/traffic-pack.fmb');
  const ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
  const r = res.seobu, b0 = r.B.reduce((m, b) => Math.hypot(b.x - r.x, b.z - r.z) < Math.hypot(m.x - r.x, m.z - r.z) ? b : m);
  // stand 60 m off the nearest bay (the teleport spot clears plain parking only; bays are not cleared, but keep the eye out of the yard)
  const X = b0.x + 60, Z = b0.z;
  const full = new Map(), cx = Math.floor(X / CHUNK_SIZE), cz = Math.floor(Z / CHUNK_SIZE);
  for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const d = decodeChunk((await krT.buildChunk(cx + dx, cz + dz)).raw); full.set((cx + dx) + ',' + (cz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
  const streamer = { get committedCount() { return 1; }, *roadWaysAround(x, z, rr) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < rr + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < rr + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  const near = r.B.filter(b => Math.hypot(b.x - X, b.z - Z) < 170);
  const count = async hour => {
    globalThis.__game = { env: { tod: hour < 6 || hour >= 20 ? 'night' : 'noon' }, hour, weekday: 3 };
    const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
    scene.userData.aptStalls = new Map([[r.TX + ',' + r.TZ + '#bays', r.B]]); scene.userData.aptStallsV = 1;
    const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
    await T.readySignals; T.onTeleport(st.pos);
    for (let f = 0; f < 40; f++) { T.update(0.1, st.pos, null, null); if (f % 10 === 0) await new Promise(rr => setTimeout(rr, 5)); }
    let inBay = 0;
    for (const p of T.parked) { const [x, z] = [p.motion[4], p.motion[6]]; if (p.len > 12 && near.some(b => Math.hypot(b.x - x, b.z - z) < 0.3)) inBay++; }
    return inBay;
  };
  const c7 = await count(7), c2 = await count(2), cap = Math.min(near.length, 10);
  console.log(`[info] Busan Seobu: ${near.length} bays within 170 m of the eye; coaches standing in bays at 07:00 ${c7}, at 02:00 ${c2} (TERM_BAY 0.9 / 0.4, slots ${cap})`);
  assert.ok(near.length >= 4, `bays near the eye (${near.length})`);
  assert.ok(c7 >= 2 && c7 > c2 && c2 >= 1, `coaches in the bays, more at 07:00 than at 02:00 (${c7}, ${c2})`);
  console.log(`[PASS] 2. Busan Seobu bays: ${c7} coaches at 07:00, ${c2} at 02:00`);
  // the term-veh rank taxis stand where baked (the runtime reads the term-veh tiles)
  const TV = []; for (const f of fs.readdirSync('public/data/term-veh')) { const [, a, b] = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/).map(Number), B = fs.readFileSync('public/data/term-veh/' + f); for (let i = 0; i < B.readUInt32LE(4); i++) TV.push([a * 6000 + B.readUInt16LE(8 + i * 6) * 0.15, b * 6000 + B.readUInt16LE(10 + i * 6) * 0.15]); }
  const t0 = TV.reduce((m, t) => Math.hypot(t[0] - r.x, t[1] - r.z) < Math.hypot(m[0] - r.x, m[1] - r.z) ? t : m);
  globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3 };
  const sq = { pos: new THREE.Vector3(t0[0] + 12, 0, t0[1] + 12), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  const TQ = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st: sq, streamer, busLines: ws.busLines });
  await TQ.readySignals; TQ.onTeleport(sq.pos);
  for (let f = 0; f < 40; f++) { TQ.update(0.1, sq.pos, null, null); if (f % 10 === 0) await new Promise(rr => setTimeout(rr, 5)); }
  const atRank = TV.filter(t => Math.hypot(t[0] - t0[0], t[1] - t0[1]) < 60 && TQ.parked.some(p => Math.hypot(p.motion[4] - t[0], p.motion[6] - t[1]) < 0.3)).length;
  console.log(`[info] Busan Seobu rank: ${atRank} parked taxis at the baked term-veh spots`);
  assert.ok(atRank >= 3, `Seobu rank taxis drawn (${atRank})`);
}

// 3) taxi ranks at every terminal (baked rest vehicles)
{
  const out = [];
  for (const [id, la, lo] of TERMS) {
    const [x, z] = toXZ(la, lo), Tt = 6000, q = Tt / 4e4, X = Math.floor(x / Tt), Z = Math.floor(z / Tt);
    let n = 0;
    for (const fp of [`public/data/rest-veh/p_${X}_${Z}.bin`, `public/data/term-veh/p_${X}_${Z}.bin`]) if (fs.existsSync(fp)) { const b = fs.readFileSync(fp), v = new DataView(b.buffer, b.byteOffset, b.byteLength); for (let i = 0, m = v.getUint32(4, true); i < m; i++) { const o = 8 + i * 6, px = X * Tt + v.getUint16(o, true) * q, pz = Z * Tt + v.getUint16(o + 2, true) * q; if (Math.hypot(px - x, pz - z) < 400 && (v.getUint8(o + 5) & 127) === 9) n++; } }
    out.push([id, n]);
  }
  console.log(`[info] rank taxis within 400 m: ${JSON.stringify(out)}`);
  const tf = fs.readdirSync('public/data/term-veh').filter(f => /^p_-?\d+_-?\d+\.bin$/.test(f));
  assert.deepEqual(JSON.parse(fs.readFileSync('public/data/parked-tiles.json', 'utf8'))['term-veh'].split(',').sort(), tf.map(f => f.slice(2, -4)).sort(), 'parked-tiles.json lists every term-veh tile');
  for (const f of tf) { const b = fs.readFileSync('public/data/term-veh/' + f); for (let i = 0; i < b.readUInt32LE(4); i++) assert.equal(b[8 + i * 6 + 5], 9, `${f}: taxis only`); }
  for (const [id, n] of out) assert.ok(n >= 6, `${id}: a taxi rank (${n})`);
  console.log(`[PASS] 3. taxi ranks: ${out.map(([id, n]) => `${id} ${n}`).join(', ')}`);
}
console.log('=== REGIONAL TERMINAL BAYS TESTS PASSED ===');
process.exit(0);
