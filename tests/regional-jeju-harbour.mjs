// [BLDG-A] V92 Jeju harbour (Jeju port 33.5200,126.5430; public/props/jeju-harbour.js, scripts/bake-jeju-harbour.mjs). On the real worker
// chunks and the runtime terrain cover (offline render, as a browser without the online map tiles builds it):
//  1. data: bake --check; berths on the car ferry routes' end (7th pier), lanes, the two passenger terminals; shapes only.
//  2. layer: every ferry whose hull is drawn water now is drawn (hull, superstructure, funnel, ramp), quay aprons, truck lane stalls
//     and the coastal terminal forecourt (paving, bollards, canopy, rank); stalls and tiles off chunk buildings and roads; no
//     block-yards stall or yard item and no baked parked vehicle in a lane slot or on the forecourt; deterministic, finite.
//  3. traffic: trucks stand in the lane stalls by FERRY_Q (17:00 more than 03:00), taxis in the rank by TAXI_Q; coaches unchanged.
//  4. gpu-a spots: a quay spot that sees a ferry with a clear line, and one on the forecourt facing the terminal.
//  5. bundle: only bundle L.THREE members, the loader chained after mountain-sites, traffic STALL_Q.
// Run: node tests/regional-jeju-harbour.mjs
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
const { JEJU_HARBOUR: J } = await import('../public/props/jeju-harbour-data.js');
const llOf = ([x, z]) => [O.lat - z / O.kz, O.lon + x / O.kx];
const TERMS = [...J.berths.map((b, i) => ['berth' + i, ...llOf(b)]), ...J.terms.map((t, i) => ['term' + i, ...llOf(t)])];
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


// block-yards inputs as at runtime: parks, and the terminal points (traffic-ext/terminals.js)
const PARKS = BY.parksOf((await import('../public/props/small-parks-data.js')).SMALL_PARKS);
const TP = (await import('../public/traffic-ext/terminals.js')).TERMINALS.map(t => toXZ(t.lat, t.lon));
const JH = await import('../public/props/jeju-harbour.js');
const { execFileSync } = await import('node:child_process');
const ll = (x, z) => (O.lat - z / O.kz).toFixed(6) + ',' + (O.lon + x / O.kx).toFixed(6);
// 1) data
{
  assert.match(execFileSync(process.execPath, ['scripts/bake-jeju-harbour.mjs', '--check'], { encoding: 'utf8' }), /check ok|missing \(skipped/);
  assert.ok(J.berths.length >= 2 && J.berths.length <= 3, `berths (${J.berths.length})`);
  assert.equal(J.terms.length, 2, 'two passenger terminals');
  assert.ok(J.lanes.length >= 30, `lane slots (${J.lanes.length})`);
  assert.ok(!/[A-Za-z가-힣]/.test(JSON.stringify(Object.values(J))), 'shapes and points only');
  const [ex, ez] = toXZ(33.52587, 126.54302);
  assert.ok(J.berths.every(b => Math.hypot(b[0] - ex, b[1] - ez) < 450), 'berths within 450 m of the car routes end');
  assert.ok(Math.min(...J.berths.map(b => Math.hypot(b[0] - ex, b[1] - ez))) < 150, 'a berth at the routes end');
  for (const b of J.berths) assert.ok(b[4] >= JH.FERRY_B / 2 + 1 && b[4] <= JH.FERRY_B / 2 + 14 && Math.abs(b[3]) === 1, 'quay side and edge');
  console.log(`[PASS] 1. data: ${J.berths.length} berths (${J.berths.map(b => ll(b[0], b[1])).join('; ')}), ${J.lanes.length} lane slots, 2 terminals`);
}
// 2) the layer on the real chunks
const nbOf = (TX, TZ) => { const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz))); return nb; };
const ctxOf = (TX, TZ) => {
  const nb = nbOf(TX, TZ), blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  return { tx: TX, tz: TZ, bAt: sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]), rd: sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), H: () => 2, cover };
};
const M = JH.make(L), CH = [...new Set([...J.berths, ...J.terms].map(([x, z]) => Math.floor(x / 500) + ',' + Math.floor(z / 500)))];
const out = { boxes: [], round: [], stalls: new Map() }, ST = {}, CTX = new Map();
for (const k of CH) {
  const [TX, TZ] = k.split(',').map(Number), ctx = ctxOf(TX, TZ); CTX.set(k, ctx);
  const r = M.harbour(ctx), st = { ...M.harbourSteps.last };
  assert.deepEqual(M.harbour(ctx), r, `${k}: deterministic`);
  for (const [kk, v] of Object.entries(st)) ST[kk] = (ST[kk] || 0) + v;
  out.boxes.push(...r.boxes); out.round.push(...r.round); for (const [kk, v] of r.stalls) out.stalls.set(kk, v);
}
console.log('[info] layer', JSON.stringify(ST), 'boxes', out.boxes.length, 'round', out.round.length, 'stall sets', [...out.stalls].map(([k, v]) => k + ' ' + v.length).join(', '));
const inBk = (x, z) => { const k = Math.floor(x / 500) + ',' + Math.floor(z / 500), c = CTX.get(k) || ctxOf(Math.floor(x / 500), Math.floor(z / 500)); return c.bAt(x, z).some(o => sp.isBldg(o) && o.pts && sp.pip(x, z, o.pts)); };
const rdk = (x, z, p, c) => { const k = Math.floor(x / 500) + ',' + Math.floor(z / 500), cx = CTX.get(k) || ctxOf(Math.floor(x / 500), Math.floor(z / 500)); return cx.rd(x, z, p, c); };
const TRUCK = [...out.stalls].filter(([k]) => k.endsWith('#trucks')).flatMap(([, v]) => v), RANKS = [...out.stalls].filter(([k]) => k.endsWith('#rank')).flatMap(([, v]) => v);
const TILES = out.boxes.filter(b => Math.abs(b.s[0] - (JH.FC_TILE - 0.04)) < 1e-6 && Math.abs(b.s[1] - 0.4) < 1e-6);
const stallPts = s0 => { const ux = Math.sin(s0.yaw), uz = Math.cos(s0.yaw); return [[0, 0], [0, 6], [0, -6], [1.3, 6], [-1.3, 6], [1.3, -6], [-1.3, -6]].map(([b, a]) => [s0.x + ux * a + uz * b, s0.z + uz * a - ux * b]); };
const inStall = (x, z) => TRUCK.some(s0 => { const dx = x - s0.x, dz = z - s0.z, a = dx * Math.sin(s0.yaw) + dz * Math.cos(s0.yaw), b = dx * Math.cos(s0.yaw) - dz * Math.sin(s0.yaw); return Math.abs(a) < 7 && Math.abs(b) < 1.6; })
  || RANKS.some(s0 => { const dx = x - s0.x, dz = z - s0.z, a = dx * Math.sin(s0.yaw) + dz * Math.cos(s0.yaw), b = dx * Math.cos(s0.yaw) - dz * Math.sin(s0.yaw); return Math.abs(a) < 3 && Math.abs(b) < 1.3; })
  || TILES.some(t => { const dx = x - t.x, dz = z - t.z, a = dx * Math.sin(t.yaw) + dz * Math.cos(t.yaw), b = dx * Math.cos(t.yaw) - dz * Math.sin(t.yaw); return Math.abs(a) < JH.FC_TILE / 2 && Math.abs(b) < JH.FC_TILE / 2; });
{
  assert.equal(ST.ferries, J.berths.length, `every ferry drawn on the offline cover (${ST.ferries}, not water ${ST.wet})`);
  assert.ok(ST.aprons >= 20, `quay aprons (${ST.aprons})`);
  assert.ok(TRUCK.length >= 40, `truck lane stalls (${TRUCK.length})`);
  assert.equal(ST.forecourts, 1, 'one forecourt (the coastal terminal; the international terminal has no road in the chunks)');
  assert.ok(TILES.length >= 50 && RANKS.length === JH.RANK, `forecourt tiles ${TILES.length}, rank ${RANKS.length}`);
  for (const it of [...out.boxes, ...out.round]) assert.ok([it.x, it.y, it.z, it.yaw, ...it.s, ...it.col].every(Number.isFinite) && it.s.every(v => v > 0), 'finite');
  assert.ok(out.boxes.length <= 2600 && out.round.length <= 160, 'within maxCount');
  const bIn = [...out.boxes, ...out.round].filter(it => inBk(it.x, it.z)).length;
  const sBad = TRUCK.filter(s0 => stallPts(s0).some(([x, z]) => inBk(x, z) || rdk(x, z, 0.5, 9) || cover(x, z) === 3)).length;
  const rBad = RANKS.filter(s0 => inBk(s0.x, s0.z) || rdk(s0.x, s0.z, 0.4, 9)).length, tBad = TILES.filter(t => inBk(t.x, t.z) || rdk(t.x, t.z, 0.5, 9)).length;
  assert.equal(bIn, 0, `no item in a chunk building (${bIn})`); assert.equal(sBad, 0, `lane stalls on land, off buildings and roads (${sBad})`);
  assert.equal(rBad, 0, 'rank stalls off buildings and roads'); assert.equal(tBad, 0, 'tiles off buildings and roads');
  // ferries: every hull point drawn water or shore sand; kinds 6 and 10 both used
  for (const B of J.berths) assert.ok(JH.hullPts(B).every(([x, z]) => cover(x, z) === 3 || cover(x, z) === 8), 'hull on water or shore sand');
  assert.ok(TRUCK.some(s0 => s0.k === 6) && TRUCK.some(s0 => s0.k === 10) && RANKS.every(s0 => s0.k === 9), 'stall kinds');
  // block-yards (runtime EX_POLYS) and baked parked vehicles: none in a lane slot, the rank or on a forecourt tile
  let byHit = 0, byN = 0;
  for (const k of CH) { const [TX, TZ] = k.split(',').map(Number), c = CTX.get(k), roads = nbOf(TX, TZ).flatMap(n => n.roads);
    BY.place({ tx: TX, tz: TZ, coll: built.get(k).coll, bAt: c.bAt, rd: c.rd, H: () => 0, cover, ex: EX, roads, parks: PARKS, lots: true, plazas: true, parkLights: true, terms: TP, exP: BY.EX_POLYS });
    const R = BY.placeSteps.last; byN += R.stalls.length; byHit += R.stalls.filter(t => inStall(t.x, t.z)).length + (R.bays || []).filter(t => inStall(t.x, t.z)).length; }
  const PK = [];
  for (const D of ['parking', 'parking-kr', 'site-veh', 'rest-veh', 'tour-veh', 'share-veh', 'site-big', 'depot-veh', 'term-veh', 'depot-veh-2']) {
    const T = D === 'parking' ? 2000 : 6000, q = T / 4e4, dir = 'public/data/' + D; if (!fs.existsSync(dir)) continue; const seen = new Set();
    for (const [, x, z] of SPOTS) { const X = Math.floor(x / T), Z = Math.floor(z / T), fp = `${dir}/p_${X}_${Z}.bin`; if (!fs.existsSync(fp) || seen.has(fp)) continue; seen.add(fp);
      const b = fs.readFileSync(fp); for (let i = 0, m = b.readUInt32LE(4); i < m; i++) { const o = 8 + i * 6, px = X * T + b.readUInt16LE(o) * q, pz = Z * T + b.readUInt16LE(o + 2) * q; PK.push([D, px, pz]); } }
  }
  const pkHit = PK.filter(([, x, z]) => inStall(x, z));
  console.log(`[info] items in buildings ${bIn}; bad lane stalls ${sBad}, rank ${rBad}, tiles ${tBad}; block-yards stalls ${byN}, in slots or tiles ${byHit}; baked parked vehicles in them ${pkHit.length}`);
  assert.equal(byHit, 0, 'block-yards keeps out'); assert.equal(pkHit.length, 0, 'no baked parked vehicle in a slot or on the forecourt');
  console.log(`[PASS] 2. layer: ${ST.ferries} ferries, ${ST.aprons} apron blocks, ${TRUCK.length} truck stalls, forecourt ${TILES.length} tiles and ${RANKS.length} rank stalls`);
}
// 3) traffic: trucks in the lane stalls by FERRY_Q, taxis in the rank by TAXI_Q
{
  globalThis.fetch = async url => {
    const s0 = String(url).replace(/^\.?\//, ''), fp = path.join(process.cwd(), 'public', s0);
    if (!s0.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
    return { ok: false, status: 404 };
  };
  globalThis.postMessage ||= () => {};
  setTrafficMeta(JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')));
  await loadTrafficPack('models/traffic-pack.fmb');
  const ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
  const run = async (X, Z, stalls, hour) => {
    globalThis.__game = { env: { tod: hour < 6 || hour >= 20 ? 'night' : 'noon' }, hour, weekday: 3 };
    const full = new Map(), cx = Math.floor(X / CHUNK_SIZE), cz = Math.floor(Z / CHUNK_SIZE);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const d = decodeChunk((await krT.buildChunk(cx + dx, cz + dz)).raw); full.set((cx + dx) + ',' + (cz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
    const streamer = { get committedCount() { return 1; }, *roadWaysAround(x, z, rr) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < rr + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < rr + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
    const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
    const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
    scene.userData.aptStalls = new Map(stalls); scene.userData.aptStallsV = 1;
    const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
    await T.readySignals; T.onTeleport(st.pos);
    for (let f = 0; f < 40; f++) { T.update(0.1, st.pos, null, null); if (f % 10 === 0) await new Promise(rr => setTimeout(rr, 5)); }
    const all = stalls.flatMap(([, v]) => v);
    return T.parked.filter(p => all.some(s0 => Math.hypot(s0.x - p.motion[4], s0.z - p.motion[6]) < 0.3)).length;
  };
  const tset = [...out.stalls].filter(([k]) => k === 'jeju-harbour-0#trucks'), t0 = tset[0][1], tc = [t0.reduce((a, s0) => a + s0.x, 0) / t0.length, t0.reduce((a, s0) => a + s0.z, 0) / t0.length];
  const t17 = await run(tc[0], tc[1], tset, 17), t3 = await run(tc[0], tc[1], tset, 3);
  const rset = [...out.stalls].filter(([k]) => k.endsWith('#rank')), rc = rset[0][1][0];
  const r12 = await run(rc.x + 15, rc.z, rset, 12), r3 = await run(rc.x + 15, rc.z, rset, 3);
  console.log(`[info] berth 0: ${t0.length} truck stalls; trucks standing at 17:00 ${t17}, at 03:00 ${t3} (FERRY_Q 0.8 / 0.15, slots 10 + 10); rank: taxis at 12:00 ${r12}, at 03:00 ${r3} of ${RANKS.length}`);
  assert.ok(t17 >= 8 && t3 >= 1 && t17 > t3, `trucks queue by the hour (${t17}, ${t3})`);
  assert.ok(r12 >= 2 && r12 >= r3, `rank taxis (${r12}, ${r3})`);
  console.log(`[PASS] 3. traffic: ${t17} trucks at 17:00, ${t3} at 03:00; ${r12} rank taxis at 12:00`);
}
// 4) gpu-a spots: on the quay behind berth 0's stern looking along the hull (land, off buildings and stalls, clear line); on the
//    forecourt by the rank, facing the terminal
{
  const B = J.berths.reduce((m, b) => { const [ex, ez] = toXZ(33.52587, 126.54302); return Math.hypot(b[0] - ex, b[1] - ez) < Math.hypot(m[0] - ex, m[1] - ez) ? b : m; });
  let best = null;
  for (let a = -JH.FERRY_L / 2 - 70; a <= -JH.FERRY_L / 2 + 10; a += 5) for (let d = B[4] + 4; d <= B[4] + 40; d += 3) {
    const [x, z] = JH.at(B, B[3] * d, a);
    if (cover(x, z) === 3 || inBk(x, z) || inStall(x, z) || rdk(x, z, 1, 9)) continue;
    const [tx2, tz2] = JH.at(B, 0, 0), D = Math.hypot(tx2 - x, tz2 - z);
    let clear = true; for (let t = 0.05; t < 1; t += 2 / D) if (inBk(x + (tx2 - x) * t, z + (tz2 - z) * t)) { clear = false; break; }
    if (clear && D >= 70 && D <= 130 && (!best || Math.abs(D - 100) < Math.abs(best.D - 100))) best = { x, z, D, h: Math.round(((Math.atan2(tx2 - x, -(tz2 - z)) * 180 / Math.PI) + 360) % 360) };
  }
  assert.ok(best, 'a quay spot with a clear line to the ferry');
  console.log(`[info] quay spot: shot(${ll(best.x, best.z)},${best.h},1.7,2,60,0): ferry centre ${best.D.toFixed(0)} m, clear line`);
  const r0 = RANKS[RANKS.length - 1], [px, pz] = J.terms[0], ux = Math.sin(r0.yaw), uz = Math.cos(r0.yaw);
  const ex = r0.x + ux * 10, ez = r0.z + uz * 10, h = Math.round(((Math.atan2(px - ex, -(pz - ez)) * 180 / Math.PI) + 360) % 360);
  assert.ok(!inBk(ex, ez) && !rdk(ex, ez, 0.5, 9), 'forecourt spot off buildings and roads');
  console.log(`[info] forecourt spot: shot(${ll(ex, ez)},${h},1.7,2,60,0): rank beside, terminal ahead`);
  console.log('[PASS] 4. gpu-a spots');
}
// 5) bundle
{
  const bsrc = fs.readFileSync('src/street-props-bundle.js', 'utf8'), msrc = fs.readFileSync('public/props/jeju-harbour.js', 'utf8'), tsrc = fs.readFileSync('src/traffic/index.js', 'utf8');
  const members = new Set(bsrc.match(/THREE: \{([^}]*)\}/)?.[1].split(',').map(s0 => s0.trim().split(':')[0]).filter(Boolean) || []);
  const used = [...new Set([...msrc.matchAll(/THREE\.(\w+)/g)].map(m => m[1]))];
  assert.ok(members.size > 3, 'bundle L.THREE members found');
  for (const u of used) assert.ok(members.has(u), `L.THREE.${u} is in the bundle subset`);
  assert.match(bsrc, /ext\(o, 'terminal-bays\.js'\)\), ext\(o, 'mountain-sites\.js'\)\), ext\(o, 'jeju-harbour\.js'\)\)/);
  assert.match(tsrc, /const STALL_Q = \{ 6: FERRY_Q, 9: TAXI_Q, 10: FERRY_Q, 11: TERM_BAY \};/);
  assert.match(fs.readFileSync('public/traffic-ext/parked-spots.js', 'utf8'), /const sq = STALL_Q\[s\.k\];/); // 20차: 주차 자리 모으기는 parked-spots.js
  console.log(`[PASS] 5. bundle: ${used.join(', ')} from L.THREE; chained after mountain-sites; traffic STALL_Q`);
}
console.log('=== REGIONAL JEJU HARBOUR TESTS PASSED ===');
process.exit(0);
