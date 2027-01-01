// [BLDG-B] Daegu Dongseong-ro as a walking street and Seomun market's approach streets by day (gpu-a shots-1215-f: ds0 to ds4 0 to 17
// people within 80 m, an office district look; sm0 to sm4 should be busy by day)
//   node tests/regional-daegu-dongseong-seomun.mjs
//  1. public/props/ped-streets.js street 0 (Dongseong-ro) on the worker-built chunks (the regional-ped-streets.mjs harness): its props
//  2. public/props/shop-fronts.js ped on Dongseong-ro: floor props on the car-free street, no empty shops, more day racks, 1.2 m or more
//     from the street props (ped-streets.js slotsOf over the four streets' data: every section 1 prop on a slot); unchanged 20 m off
//  3. public/npc/regional-crowd.js: PED_WALKS unchanged, PED_WALKS_MORE Dongseong-ro takes the living streets (kind 1) too, Seongan keeps
//     kind 0 only; on-street points on the lines; attrW 1, at() ped 10 to 22 h, chains; VISIT_SITES_MORE Seomun market 9 to 19 h with
//     the visit lift, VISIT_CAP and a day floor of 24 (no night floor), none 1 km off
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

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const byH = (T, h) => { const t = (((h - 0.5) % 24) + 24) % 24, i = Math.floor(t), f = t - i; return T[i] * (1 - f) + T[(i + 1) % 24] * f; };
const ROOT = process.cwd(), toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const CFJ = JSON.parse(fs.readFileSync('public/traffic-ext/car-free.json', 'utf8'));
// on-street audit points (on the OSM pedestrian lines; gpu-a's sa0 stood in a car park, sa3 and sa4 98 and 114 m off the street)
const ON = [['dsA', 35.86911, 128.59553], ['dsB', 35.86987, 128.59511], ['dsC', 35.86880, 128.59487]];
// 2. worker build of the street's chunks, placeSteps
const siteKeys = new Set([...PED_STREETS.p, ...PED_STREETS.e].filter(q => (q.length === 8 ? q[6] : q[5]) === 0).map(([x, z]) => `${Math.floor(x / 500)},${Math.floor(z / 500)}`));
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
    if (p.street !== 0) continue;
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
assert.ok(per.planter >= 6 && per.bench >= 4 && per.lamp >= 6 && per.bollard >= 8, `dongseong: ${JSON.stringify(per)}`);
console.log(`[PASS] 1. Dongseong-ro props (ped-streets street 0) ${JSON.stringify(per)}, ${nPieces} paving pieces (${inBPieces} centres in buildings)`);

// 2. shop-front spill on the street (public/props/shop-fronts.js ctx.ped): floor props stand on the car-free street, no empty shops or
//    early-closing restaurants in its fronts, day racks for 60% of the retail fronts; elsewhere the output is unchanged
{
  const sf = await import('../src/shop-fronts.js'), SF = (await import('../public/props/shop-fronts.js')).make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, groundIndex: sp.groundIndex, facesFromShop: () => [], placeBoardsSteps: function* () { return []; }, lin: v => v });
  // ped20: within 20 m of a street line (the fronts of the street cells and their props)
  const ped20 = (x, z) => RC.pedLines(CFJ.w, O).some(l => l.P.some((q, i) => i && segD(x, z, l.P[i - 1][0], l.P[i - 1][1], q[0], q[1]) < 20));
  const ped = SF.pedOf(RC.pedLines(CFJ.w, O)), { ChunkCollider } = await import('../src/streamer.js');
  assert.equal(SF.PED_D, 7);
  const makeGeo = p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.norm, 3)); g.setAttribute('color', new THREE.BufferAttribute(p.col, 3)); if (p.idx) g.setIndex(new THREE.BufferAttribute(p.idx, 1)); return g; };
  const kindOf = it => it.t === 0 ? (it.s[2] < 0 ? 'door' : 'housing') : it.t === 1 ? (it.ph === 0 ? 'vacant' : it.ph === 1 ? 'shutter' : 'stand') : it.t === 2 ? 'tables' : 'bike';
  const CL = [];
  // the street's prop slots (ped-streets.js slotsOf) hold every prop placed in section 1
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
    for (const it of a0) if (near(it) && (it.t >= 2 || it.t === 1 && it.ph === 2)) { const [x, z] = spot(it), d = Math.min(...PSP.map(p => Math.hypot(p.x - x, p.z - z))); CL.push(+d.toFixed(2)); }
    for (const it of a0) if (near(it)) { cnt(A, it); // tables and bikes stand in front (racks and shutters have their origin on the wall line)
      if (it.t >= 2) assert.ok(!bAt(it.x, it.z).some(o => sp.isBldg(o) && sp.pip(it.x, it.z, o.pts)), 'floor prop outside buildings'); }
    // away from the street (20 m from every line) the output is the old one
    const key = it => JSON.stringify(it);
    assert.deepEqual(a0.filter(far).map(key).sort(), b0.filter(far).map(key).sort(), 'unchanged away from the street');
  }
  CL.sort((a, b) => a - b); console.log(`[info] front props to the nearest street prop: ${CL.filter(d => d < 1.2).length} of ${CL.length} under 1.2 m, nearest ${CL.slice(0, 8)}`);
  console.log(`[info] fronts within 7 m of the street, before ${JSON.stringify(B)}, after ${JSON.stringify(A)}`);
  assert.equal(A.vacant || 0, 0, 'no empty shops on the street');
  assert.ok(CL.length && CL[0] >= 1.2, `front props 1.2 m or more from the street props (nearest ${CL[0]})`);
  assert.ok((A.stand || 0) >= 20 && (A.stand || 0) > 1.5 * (B.stand || 0), `day racks on the street ${B.stand || 0} -> ${A.stand || 0}`);
  assert.ok((A.tables || 0) >= (B.tables || 0) && (A.bike || 0) >= (B.bike || 0));
  console.log(`[PASS] 2. shop fronts on Dongseong-ro: racks ${B.stand || 0} -> ${A.stand}, tables ${B.tables || 0} -> ${A.tables || 0}, bikes ${B.bike || 0} -> ${A.bike || 0}, empty shops ${B.vacant || 0} -> 0`);
}
// 3. crowds
{
  assert.deepEqual(RC.PED_WALKS, [['Seongan-gil', 36.6355, 127.4885, 550]], 'PED_WALKS unchanged');
  assert.deepEqual(RC.PED_WALKS_MORE, [['Dongseong-ro', 35.8693, 128.5955, 450, [0, 1]]]);
  const PL = RC.pedLines(CFJ.w, O), [cx, cz] = toXZ(35.8693, 128.5955), inC = l => l.P.some(([x, z]) => Math.hypot(x - cx, z - cz) <= 450);
  const dg = PL.filter(inC), kinds = new Set(CFJ.w.filter(r => { const P = []; for (let i = 1; i + 1 < r.length; i += 2) P.push([r[i], r[i + 1]]); return inC({ P }); }).map(r => r[0]));
  assert.ok(kinds.has(1) && dg.length >= 8, `Dongseong-ro lines ${dg.length}, kinds ${[...kinds]}`);
  // Seongan keeps its pedestrian lines only (kind 0)
  const [sx, sz] = toXZ(36.6355, 127.4885), sg = PL.filter(l => l.P.some(([x, z]) => Math.hypot(x - sx, z - sz) <= 550));
  assert.equal(sg.length, CFJ.w.filter(r => { if (r[0] !== 0) return false; for (let i = 1; i + 1 < r.length; i += 2) if (Math.hypot(r[i] - sx, r[i + 1] - sz) <= 550) return true; return false; }).length);
  const dLine = (x, z) => { let d = Infinity; for (const l of dg) for (let i = 1; i < l.P.length; i++) d = Math.min(d, segD(x, z, l.P[i - 1][0], l.P[i - 1][1], l.P[i][0], l.P[i][1])); return d; };
  for (const [id, la, lo] of ON) assert.ok(dLine(...toXZ(la, lo)) < 2, `${id} on a Dongseong-ro line`);
  const C = RC.createRegionalCrowd({ markets: [], hours: [8, 16] }, (la, lo) => toXZ(la, lo)), [bx, bz] = toXZ(35.86987, 128.59511);
  assert.equal(RC.attrW(bx, bz, O), 1);
  assert.equal(C.at(bx, bz, 14, 1, 3).ped, 'Dongseong-ro'); assert.equal(C.at(bx, bz, 9, 1, 3).ped, null);
  const ch = RC.promChains(dg, Math.floor(bx / 500), Math.floor(bz / 500), 500, () => true, () => 0);
  assert.ok(ch.length >= 4, `chains on Dongseong-ro ${ch.length}`);
  // Seomun market
  const sm = RC.VISIT_SITES_MORE.find(q => q[0] === 'Seomun market');
  assert.deepEqual(sm, ['Seomun market', 35.8694, 128.5805, 400, 9, 19, 24, 0]);
  assert.equal(RC.VISIT_SITES_MORE.find(q => q[0] === 'Hahoe')[0], 'Hahoe');
  const out = {};
  for (const [id, la, lo] of [['sm0', 35.8690, 128.5810], ['sm1', 35.8698, 128.5802], ['sm3', 35.8695, 128.5822], ['sm4', 35.8685, 128.5798]]) {
    const [x, z] = toXZ(la, lo);
    assert.equal(C.at(x, z, 13, 1, 3).visit, 'Seomun market', `${id} 13 h`); assert.equal(C.at(x, z, 20, 1, 3).visit, null, `${id} 20 h`);
    // the visit adds VISIT_CAP to the hour-scaled base
    assert.ok(C.at(x, z, 13, 1, 3).cap(40) >= RC.VISIT_CAP + 10, `${id} cap ${C.at(x, z, 13, 1, 3).cap(40)}`);
    assert.equal(C.floorAt(x, z, 13), Math.round(24 * byH(RC.VISIT_HOUR, 13) / Math.max(...RC.VISIT_HOUR)));
    assert.equal(C.floorAt(x, z, 20), 0, `${id}: no night floor`);
    out[id] = C.floorAt(x, z, 13);
  }
  assert.equal(C.at(...toXZ(35.8780, 128.5805), 13, 1, 3).visit, null, '1 km north: none');
  console.log(`[PASS] 3. Dongseong-ro ${dg.length} lines (kinds 0, 1), ${ch.length} chains in dsB's chunk; Seomun market 9 to 19 h, floors at 13 h ${JSON.stringify(out)}`);
}
console.log('=== REGIONAL DAEGU DONGSEONG SEOMUN TESTS PASSED ===');
process.exit(0);
