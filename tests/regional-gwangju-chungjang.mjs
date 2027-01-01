// [BLDG-B] Gwangju Chungjang-ro as a narrow pedestrian shopping street (gpu-a shots-1215-g section 2: it read as an office district with
// wide roads; cr4 0 people within 80 m; cars drove the street: its 245 ped-streets pieces lie on class 3 tile roads, 141 of them away
// from car-free.json lines). Seongan-gil's treatment (tests/regional-seongan-ped-street.mjs, copied)
//   node tests/regional-gwangju-chungjang.mjs
//  1. public/traffic-ext/car-free-more.json (scripts/bake-car-free-more.mjs from ped-streets-data.js street 2): reproduced, Chungjang-ro
//     only, 900 m+; on-street points on it; car-free.js takes it (no car on the street), other places answer as before
//  2. ped-streets.js street 2 props on the worker-built chunks
//  5. shop-fronts.js spill on the street (car-free.json + car-free-more.json rows): no empty shops, racks x1.5, 1.2 m+ from street props
//  3. regional-crowd.js PED_WALKS and PED_WALKS_MORE unchanged, PED_WALKS_EXTRA Chungjang-ro: lines, attrW 1, at() ped 10 to 22 h,
//     chains; npc.js and shop-fronts.js read car-free-more.json
//  4. traffic on the real regional roads, Friday 20:00, 40 s at crA and crM: no car on a car-free edge, no vehicle within 6.5 m of the
//     street unless on an open edge crossing it
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES, ROAD_Y } from '../src/worker-tables.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { ChunkCollider } from '../src/streamer.js';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createTrafficManager } from '../src/traffic/index.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { decodeChunk } from '../src/chunk-format.js';
import { loadCarFree } from '../public/traffic-ext/car-free.js';
import * as RC from '../public/npc/regional-crowd.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
import { railOf, segD } from '../scripts/lib/korea-cells.mjs';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { PED_STREETS } from '../public/props/ped-streets-data.js';
import { createCarFree } from '../public/traffic-ext/car-free.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const ROOT = process.cwd(), toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const CFJ0 = JSON.parse(fs.readFileSync('public/traffic-ext/car-free.json', 'utf8')), CFM = JSON.parse(fs.readFileSync('public/traffic-ext/car-free-more.json', 'utf8'));
// the rows npc.js and shop-fronts.js pass to pedLines
const CFJ = { w: [...CFJ0.w, ...CFM.w] };
// on-street audit points (on the OSM pedestrian lines; gpu-a's sa0 stood in a car park, sa3 and sa4 98 and 114 m off the street)
const ON = [['crA', 35.14776, 126.91711], ['crB', 35.14811, 126.91650], ['crC', 35.14724, 126.91788], ['crM', 35.14990, 126.91390]];
// 1. car-free-more.json: the bake reproduces it; Chungjang-ro rows only (street 2 pieces chained), 900 m or more; the on-street points
//    on them; car-free.js takes them (near on the street, and only with the file); the downtown lines and yards answer as before
{
  execFileSync(process.execPath, ['scripts/bake-car-free-more.mjs', '--check'], { stdio: 'pipe' });
  assert.deepEqual(CFM.streets, ['chungjang']);
  let m = 0; for (const r of CFM.w) { assert.equal(r[0], 0); for (let i = 3; i < r.length; i += 2) m += Math.hypot(r[i] - r[i - 2], r[i + 1] - r[i - 1]); }
  assert.ok(m >= 900, `Chungjang-ro rows ${Math.round(m)} m`);
  const dLine = (x, z) => { let d = Infinity; for (const r of CFM.w) for (let i = 3; i < r.length; i += 2) d = Math.min(d, segD(x, z, r[i - 2], r[i - 1], r[i], r[i + 1])); return d; };
  for (const [id, la, lo] of ON) assert.ok(dLine(...toXZ(la, lo)) < 2, `${id} on a Chungjang-ro line`);
  const rj = f => JSON.parse(fs.readFileSync(f, 'utf8')), Y = rj('public/traffic-ext/rail-yards.json'), V = rj('public/props/village-walks.json');
  const C1 = createCarFree(CFJ0, Y, V, CFM), C0 = createCarFree(CFJ0, Y, V);
  for (const [id, la, lo] of ON) { const [x, z] = toXZ(la, lo); assert.ok(C1.near(x, z, 3), `${id} car-free`); }
  assert.ok(ON.some(([, la, lo]) => !C0.near(...toXZ(la, lo), 3)), 'some of the street was not car-free before');
  for (const [la, lo] of [[37.87896, 127.72676], [36.63439, 127.48913], [35.9400, 126.9460], [35.8698, 128.5938], [36.5390, 128.5180]]) { const [x, z] = toXZ(la, lo); assert.equal(C1.near(x, z, 10), C0.near(x, z, 10)); assert.equal(C1.parkOk(x, z), C0.parkOk(x, z)); }
  const L = await loadCarFree(); assert.equal(L.village, C1.village, 'loadCarFree reads car-free-more.json');
  console.log(`[PASS] 1. car-free-more.json: ${CFM.w.length} Chungjang-ro rows, ${Math.round(m)} m, car-free; other places unchanged`);
}
// 2. worker build of the street's chunks, placeSteps
const siteKeys = new Set([...PED_STREETS.p, ...PED_STREETS.e].filter(q => (q.length === 8 ? q[6] : q[5]) === 2).map(([x, z]) => `${Math.floor(x / 500)},${Math.floor(z / 500)}`));
const keys = [...new Set([...siteKeys].flatMap(k => { const [tx, tz] = k.split(',').map(Number), o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) o.push(`${tx + a},${tz + b}`); return o; }))].sort();
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
const raws = [];
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (const k of keys) { const [tx, tz] = k.split(',').map(Number); raws.push({ tx, tz, buf: (await kr.buildChunk(tx, tz)).raw }); }
} finally { globalThis.fetch = origFetch; }
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = [];
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const r of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); built.push({ ...r, coll: last.coll, roadSegs: last.roadSegs, shop: last.shop, road: last.road }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const { make } = await import('../public/props/ped-streets.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg };
const PS = make(L);
const byKey = new Map(built.map(c => [`${c.tx},${c.tz}`, c]));
const rail = new Map();
const onRail = (x, z, r) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const tx = Math.floor(x / 500) + a, tz = Math.floor(z / 500) + b, k = `${tx},${tz}`; if (!rail.has(k)) rail.set(k, railOf(tx, tz)); for (const [ax, az, bx, bz, s] of rail.get(k)) if (s !== 1 && segD(x, z, ax, az, bx, bz) < r) return true; } return false; };
const per = { planter: 0, bench: 0, lamp: 0, bollard: 0 };
const PSP = [];
let nPieces = 0, inBPieces = 0, nItems = 0;
const ROADY = [...ROAD_Y.slice(0, 8), 0];
for (const c of built) {
  if (!siteKeys.has(`${c.tx},${c.tz}`)) continue;
  const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = byKey.get(`${c.tx + a},${c.tz + b}`); if (q) nb.push(q); }
  const blds = nb.flatMap(q => q.coll.filter(b => sp.isBldg(b) && b.pts)), roads = nb.flatMap(q => q.roadSegs || []);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const inB = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  const ox = c.tx * 500, oz = c.tz * 500, H = (x, z) => 0.003 * (x - ox) - 0.002 * (z - oz);
  const ctx = { tx: c.tx, tz: c.tz, bAt, rd, H };
  const out = PS.placeSteps(ctx), st = PS.placeSteps.last;
  assert.deepEqual(PS.placeSteps(ctx), out, 'deterministic');
  nItems += out.length;
  for (const it of out) assert.ok([it.x, it.y, it.z, it.yaw, it.p || 0, ...it.s, ...it.col].every(Number.isFinite), 'finite');
  for (const p of st.props) {
    if (p.street !== 2) continue;
    per[p.k]++; PSP.push(p);
    assert.ok(!inB(p.x, p.z) && !rd(p.x, p.z, 0.15, 5), `${p.k} clear of buildings and the carriageway at ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
    assert.ok(!onRail(p.x, p.z, 2), `${p.k} off the track bed`);
  }
  for (const [x, z, , , hw, cl] of PS.of(c.tx, c.tz).p) {
    nPieces++; if (inB(x, z)) { inBPieces++; assert.ok(!out.some(it => it.x === x && it.z === z), 'no slab with the centre in a building'); continue; }
    const slab = out.find(it => it.x === x && it.z === z && it.s[1] === 0.3);
    assert.ok(slab, 'paving slab for every piece');
    assert.ok(slab.y + 0.15 >= H(x, z) + ROADY[cl] + 0.03 - 0.02, 'slab top above the road surface');
    assert.ok(Math.abs(slab.s[0] - 2 * hw) < 1e-9, 'slab spans the street width');
  }
}
assert.ok(inBPieces <= nPieces * 0.02, `paving pieces with the centre inside a building ${inBPieces} of ${nPieces}`);
assert.ok(per.planter >= 6 && per.bench >= 4 && per.lamp >= 6 && per.bollard >= 8, `chungjang: ${JSON.stringify(per)}`);
console.log(`[PASS] 2. Chungjang-ro props (ped-streets street 2) ${JSON.stringify(per)}, ${nPieces} paving pieces (${inBPieces} centres in buildings)`);

// 5. shop-front spill on the street (public/props/shop-fronts.js ctx.ped): floor props stand on the car-free street, no empty shops or
//    early-closing restaurants in its fronts, day racks for 60% of the retail fronts; elsewhere the output is unchanged
{
  const sf = await import('../src/shop-fronts.js'), SF = (await import('../public/props/shop-fronts.js')).make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, groundIndex: sp.groundIndex, facesFromShop: () => [], placeBoardsSteps: function* () { return []; }, lin: v => v });
  // ped20: within 20 m of a street line (the fronts of the street cells and their props)
  const ped20 = (x, z) => RC.pedLines(CFJ.w, O).some(l => l.P.some((q, i) => i && segD(x, z, l.P[i - 1][0], l.P[i - 1][1], q[0], q[1]) < 20));
  const ped = SF.pedOf(RC.pedLines(CFJ.w, O)), { ChunkCollider } = await import('../src/streamer.js');
  assert.equal(SF.PED_D, 7);
  const makeGeo = p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.norm, 3)); g.setAttribute('color', new THREE.BufferAttribute(p.col, 3)); if (p.idx) g.setIndex(new THREE.BufferAttribute(p.idx, 1)); return g; };
  const kindOf = it => it.t === 0 ? (it.s[2] < 0 ? 'door' : 'housing') : it.t === 1 ? (it.ph === 0 ? 'vacant' : it.ph === 1 ? 'shutter' : 'stand') : it.t === 2 ? 'tables' : 'bike';
  const CL = [], CLK = [];
  // the street's prop slots (ped-streets.js slotsOf) hold every prop placed in section 2
  const SLOTS = (await import('../public/props/ped-streets.js')).slotsOf(PED_STREETS.p, PED_STREETS.e);
  for (const q of PSP) assert.ok(SLOTS.some(([x, z]) => Math.hypot(x - q.x, z - q.z) < 0.01), `${q.k} at a slot`);
  const B = {}, A = {}, cnt = (o, it) => { const k = kindOf(it); o[k] = (o[k] || 0) + 1; };
  for (const c of built) {
    if (!siteKeys.has(`${c.tx},${c.tz}`) || !c.shop) continue;
    const coll = new ChunkCollider(); coll.setChunk(`${c.tx},${c.tz}`, c.coll);
    const blds = c.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => coll.quads(b)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
    const ctx = { tx: c.tx, tz: c.tz, coll: c.coll, bAt, rd: sp.run(sp.roadIndex(c.roadSegs, 9, undefined, 0.3)), H: () => 0, ter: () => true, shop: makeGeo(c.shop), rm: c.road ? [makeGeo(c.road)] : [], kr: true };
    const b0 = sf.placeShopFronts(ctx), a0 = sf.placeShopFronts({ ...ctx, ped, pedSlots: SLOTS });
    assert.deepEqual(sf.placeShopFronts({ ...ctx, ped, pedSlots: SLOTS }), a0, 'deterministic');
    const near = it => ped(it.x, it.z), far = it => !ped20(it.x, it.z);
    for (const it of b0) if (near(it)) cnt(B, it);
    // the floor spot of a front prop: tables and bikes at their origin, a rack 0.5 m out from the wall
    const spot = it => it.t === 1 ? [it.x + Math.sin(it.yaw) * 0.5, it.z + Math.cos(it.yaw) * 0.5] : [it.x, it.z];
    for (const it of a0) if (near(it) && (it.t >= 2 || it.t === 1 && it.ph === 2)) { const [x, z] = spot(it); let d = Infinity, w = null; for (const p of PSP) { const e = Math.hypot(p.x - x, p.z - z); if (e < d) { d = e; w = p.k; } } CL.push(+d.toFixed(2)); if (d < 1.2) CLK.push([kindOf(it), w, +d.toFixed(2), Math.round(x), Math.round(z)]); }
    for (const it of a0) if (near(it)) { cnt(A, it); // tables and bikes stand in front (racks and shutters have their origin on the wall line)
      if (it.t >= 2) assert.ok(!bAt(it.x, it.z).some(o => sp.isBldg(o) && sp.pip(it.x, it.z, o.pts)), 'floor prop outside buildings'); }
    // away from the street (20 m from every line) the output is the old one
    const key = it => JSON.stringify(it);
    assert.deepEqual(a0.filter(far).map(key).sort(), b0.filter(far).map(key).sort(), 'unchanged away from the street');
  }
  CL.sort((a, b) => a - b); console.log(`[info] front props to the nearest street prop: ${CL.filter(d => d < 1.2).length} of ${CL.length} under 1.2 m, nearest ${CL.slice(0, 8)} ${JSON.stringify(CLK)}`);
  console.log(`[info] fronts within 7 m of the street, before ${JSON.stringify(B)}, after ${JSON.stringify(A)}`);
  assert.equal(A.vacant || 0, 0, 'no empty shops on the street');
  assert.ok(CL.length && CL[0] >= 1.2, `front props 1.2 m or more from the street props (nearest ${CL[0]})`);
  assert.ok((A.stand || 0) >= 20 && (A.stand || 0) > 1.5 * (B.stand || 0), `day racks on the street ${B.stand || 0} -> ${A.stand || 0}`);
  assert.ok((A.tables || 0) >= (B.tables || 0) && (A.bike || 0) >= (B.bike || 0));
  console.log(`[PASS] 5. shop fronts on Chungjang-ro: racks ${B.stand || 0} -> ${A.stand}, tables ${B.tables || 0} -> ${A.tables || 0}, bikes ${B.bike || 0} -> ${A.bike || 0}, empty shops ${B.vacant || 0} -> 0`);
}
// 3
{
  assert.deepEqual(RC.PED_WALKS, [['Seongan-gil', 36.6355, 127.4885, 550]], 'PED_WALKS unchanged');
  assert.deepEqual(RC.PED_WALKS_MORE, [['Dongseong-ro', 35.8693, 128.5955, 450, [0, 1]]], 'PED_WALKS_MORE unchanged');
  assert.deepEqual(RC.PED_WALKS_EXTRA.find(q => q[0] === 'Chungjang-ro'), ['Chungjang-ro', 35.1500, 126.9140, 550, [0]]);
  const PL = RC.pedLines(CFJ.w, O), [cx, cz] = toXZ(35.1500, 126.9140), cj = PL.filter(l => l.P.some(([x, z]) => Math.hypot(x - cx, z - cz) <= 550));
  assert.ok(cj.length >= CFM.w.length, `Chungjang-ro lines ${cj.length}`);
  const [px, pz] = toXZ(35.14990, 126.91390);
  assert.equal(RC.attrW(px, pz, O), 1);
  const C = RC.createRegionalCrowd({ markets: [], hours: [8, 16] }, (la, lo) => toXZ(la, lo));
  assert.equal(C.at(px, pz, 14, 1, 3).ped, 'Chungjang-ro'); assert.equal(C.at(px, pz, 9, 1, 3).ped, null); assert.equal(C.at(px, pz, 22, 1, 3).ped, null);
  const ch = RC.promChains(cj, Math.floor(px / 500), Math.floor(pz / 500), 500, () => true, () => 0);
  assert.ok(ch.length >= 4, `chains down the street ${ch.length}`);
  const src = fs.readFileSync('public/npc/npc.js', 'utf8'), sfs = fs.readFileSync('public/props/shop-fronts.js', 'utf8');
  assert.ok(src.includes("'traffic-ext/car-free-more.json'") && src.includes('m.pedLines(cfm?.w, manifest.origin)'), 'npc.js reads car-free-more.json');
  assert.ok(sfs.includes("'../traffic-ext/car-free-more.json'"), 'shop-fronts.js reads car-free-more.json');
  console.log(`[PASS] 3. ${cj.length} Chungjang-ro lines, ${ch.length} chains in crM's chunk, cap +${RC.PED_CAP} 10 to 22 h`);
}
const CF = await loadCarFree();
// 4) traffic on the real regional roads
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
const segD2 = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
async function run(la, lo, secs, hour, wd) {
  const [X, Z] = toXZ(la, lo), full = await chunksAt(X, Z);
  const streamer = { get committedCount() { return 1; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  globalThis.__game = { env: { tod: hour < 6 || hour >= 20 ? 'night' : 'noon' }, hour, weekday: wd };
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals; T.onTeleport(st.pos);
  const S = { in150: 0, along: 0, flagged: 0, carOnCf: 0, busOnCf: 0, onCf: 0, eye: 0, seen: 0, live: 0, samples: [] };
  for (let f = 0; f < secs * 10; f++) {
    T.update(0.1, st.pos, null, null);
    if (f % 10 === 0) await new Promise(r => setTimeout(r, 5));
    if (f < 100 || f % 20) continue;
    const live = T.graph.edges.filter(e => e.kr && !e.dead && e.pts?.length >= 4);
    S.live = Math.max(S.live, live.length);
    // an edge along a car-free line (by the module's own rule) that is not flagged; flagged edges near the shot
    for (const e of live) if (Math.hypot(e.mx - X, e.mz - Z) < 400) { if (CF.edgeCarFree(e.pts) && !e.cf) S.along++; if (e.cf) S.flagged++; }
    for (const a of T.agents) if (a.active && a.edge?.cf) a.isBus ? S.busOnCf++ : S.carOnCf++;
    const onLive = (x, z) => live.some(e => { if (e.cf) return false; for (let i = 0; i + 3 < e.pts.length; i += 2) if (segD2(x, z, e.pts[i], e.pts[i + 1], e.pts[i + 2], e.pts[i + 3]) < (e.w || 6) / 2 + 1) return true; return false; });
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
        // within 6.5 m of the street (car-free.js parks no car within PARK 7 m; as on Seongan-gil)
        if (CF.near(x, z, 6.5) && !onLive(x, z)) { S.onCf++; if (S.samples.length < 5) S.samples.push([o.name, Math.round(x), Math.round(z)]); }
      }
    });
  }
  S.T = T; S.X = X; S.Z = Z;
  return S;
}
const res = [];
for (const [id, la, lo] of ON.filter(s => s[0] === 'crA' || s[0] === 'crM')) {
  const S = await run(la, lo, 40, 20, 5);
  console.log(`[info] ${id} Fri 20:00: ${S.live} live edges, ${S.flagged} flagged near, cars on flagged ${S.carOnCf} (buses ${S.busOnCf}), vehicle samples in 150 m ${S.in150}, in 250 m ${S.seen}, on the street ${S.onCf} ${JSON.stringify(S.samples)}`);
  res.push([id, S]);
}
for (const [id, S] of res) {
  assert.ok(S.flagged > 0 && S.along === 0, `${id}: street edges flagged`);
  assert.equal(S.carOnCf, 0, `${id}: no car on a car-free edge`);
  assert.equal(S.onCf, 0, `${id}: no vehicle on the street`);
}
console.log(`[PASS] 4. traffic: ${res.map(([n, S]) => `${n} ${S.in150} vehicle samples within 150 m, 0 on the street`).join('; ')}`);
console.log('=== REGIONAL GWANGJU CHUNGJANG TESTS PASSED ===');
process.exit(0);
