// Regional city buses at the bus shelters (bldg-d src/props/bus-stops.js fitFixedStops; public/traffic-ext/regional.js planRegionalBuses;
// public/npc/regional-crowd.js createShelterWait, createBusRiders)
//   node tests/korea-bus-shelters.mjs [lat lon]   (default Seomyeon, Busan; e.g. 35.8690 128.5960 for Daegu Dongseong-ro)
//  1. pure: waitTarget by hour (few at 03, more at 18, never over WAIT_MAX)
//  2. real chunks, stops (public/korea bs_ tiles via korea-stops.js), fitted shelters (createBusStops): most shelters within 15 m of a
//     stop point on an estimated route; stop points 18 m from the edge start and 7 m from its end
//  3. 6 min by a served shelter (Wednesday 10:00): buses call with the front door within 8 m of a shelter (7 in 10 calls), people wait under it,
//     board through the door, the bus holds at most WAIT_HOLDBUS s for them; waiters stand off the carriageway; most routes within 450 m
//     run a bus (buses spread over the routes, traffic krPick and the spawn pick)
// Regional intercity bus terminals (public/traffic-ext/terminals.js with src/traffic/index.js; queues: public/npc/regional-crowd.js
// createTerminalFlow via public/npc/npc.js). Real regional scene by Dongdaegu (worker-built chunks, real ChunkCollider), real citizen and
// traffic managers, no browser (harness of tests/perf-guard-regional.mjs).
//  1. pure parts: service hours, timetable slots, the stand (alight then the next slot), terminal stops in world space with names the
//     coach planner takes;
//  2. Wednesday 10:00, 8 min by the terminal: a bay at the Dongdaegu terminal, coaches stand and depart only on their slots, stands
//     at most ALIGHT + hw; a queue forms on the pavement (slots off the carriageway), people board before departures and step off
//     arriving coaches;
//  3. 02:00: coaches off (no stand at a bay), no bays, the queue given back.
// Run: node tests/korea-terminals.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider, segProj, mkEl, ldJ, svJ, n3, getSh, assetUrl } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack, createTrafficManager } from '../src/traffic/index.js';
import { loadGlbGeometries } from '../src/glb-lite.js';
import { wanted, lifeText } from '../src/traffic/street-life.js';
import { FleetSpecs } from '../src/fleet/specs.js';
import * as Dist from '../src/districts.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const ROOT = process.cwd(), PUB = path.join(ROOT, 'public');
const manifest = JSON.parse(fs.readFileSync(path.join(PUB, 'chunks/manifest.json'), 'utf8')), O = manifest.origin;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const LAT = +(process.argv[2] || 35.1565), LON = +(process.argv[3] || 129.0590), X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz, TX = Math.floor(X / CHUNK_SIZE), TZ = Math.floor(Z / CHUNK_SIZE);
// files from public/ for every fetch (relative, ./, or file:// under public)
const fileFetch = async url => {
  const s = String(url).replace(/^file:\/\/.*?\/public\//, '').replace(/^\.?\//, ''), fp = path.join(PUB, s);
  if (s.includes('://') || !fs.existsSync(fp)) return { ok: false, status: 404, json: async () => { throw Error(s); }, arrayBuffer: async () => { throw Error(s); } };
  const b = fs.readFileSync(fp);
  return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => ab(b), text: async () => b.toString('utf8') };
};
globalThis.fetch = fileFetch;

// scene: 3x3 regional chunks (korea streamer), worker-built (collider buildings and road surfaces)
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
const raws = [];
for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
  assert.ok(!manifest.chunks[`${TX + dx},${TZ + dz}`], 'regional chunk');
  raws.push({ tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw });
}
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
  for (const r of raws) {
    last = null;
    self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } });
    assert.equal(last?.type, 'built');
    built.push({ ...r, coll: last.coll, road: last.road });
  }
} finally { delete globalThis.self; globalThis.fetch = fileFetch; }
const coll = new ChunkCollider();
for (const c of built) { coll.setChunk(`${c.tx},${c.tz}`, c.coll); coll.setRoad(`${c.tx},${c.tz}`, c.road); }
const ways = new Map();
for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) === 2 || Math.abs(dz) === 2) { const tx = TX + dx, tz = TZ + dz; ways.set(tx + ',' + tz, decodeChunk((await kr.buildChunk(tx, tz)).raw).roads.map(q => { const pts = []; for (let i = 0; i < q.pts.length; i += 2) pts.push([q.pts[i], q.pts[i + 1]]); return { c: q.c, w: q.w, f: q.flags, o: q.flags >> 1 & 1, bridge: !!(q.flags & 1), pts }; })); }
for (const r of raws) ways.set(r.tx + ',' + r.tz, decodeChunk(r.buf).roads.map(q => { const pts = []; for (let i = 0; i < q.pts.length; i += 2) pts.push([q.pts[i], q.pts[i + 1]]); return { c: q.c, w: q.w, f: q.flags, o: q.flags >> 1 & 1, bridge: !!(q.flags & 1), pts }; }));
let cc = 2;
const streamer = {
  korea: kr, get committedCount() { return cc; },
  *roadWaysAround(x, z, r) { for (let tz = Math.floor((z - r) / CHUNK_SIZE); tz <= Math.floor((z + r) / CHUNK_SIZE); tz++) for (let tx = Math.floor((x - r) / CHUNK_SIZE); tx <= Math.floor((x + r) / CHUNK_SIZE); tx++) yield* ways.get(tx + ',' + tz) || []; },
  roadSegsAround: () => [], hasTerrainAt: () => true,
};

globalThis.__game = { hour: 10, weekday: 3, env: { tod: 'day' } };
const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true, camYaw: 0 };
const scene = new THREE.Scene(), env = { tod: 'day' };
// traffic first: with a document it would draw its sign atlas on a canvas
setTrafficMeta(JSON.parse(fs.readFileSync(path.join(PUB, 'data/traffic-meta.json'), 'utf8')));
await loadTrafficPack('models/traffic-pack.fmb');
const ws = JSON.parse(fs.readFileSync(path.join(PUB, 'data/world-static.json'), 'utf8'));
const tcoll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll: tcoll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.onTeleport(st.pos);
// browser stubs for the citizen manager (as scripts/bench-npc-traffic.mjs) and its bundle library (src/lazy-entry.js extMod)
const element = () => ({ style: {}, classList: { toggle() {} }, appendChild() {}, querySelector: element, remove() {}, addEventListener() {}, blur() {}, before() {}, setAttribute() {}, querySelectorAll: () => [], get children() { return [element(), element()]; } }); // before, children: 대화창의 대화/동네 상황판 전환 단추(npc-ui.js)
globalThis.document = { body: element(), createElement: element, getElementById: () => element(), baseURI: pathToFileURL(PUB).href + '/', activeElement: null };
globalThis.addEventListener = globalThis.removeEventListener = () => {};
globalThis.innerWidth = 1280; globalThis.innerHeight = 720;
for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(globalThis, k, { value: { getItem: () => null, setItem() {} }, configurable: true });
const { DataTexture, RGBAFormat, FloatType, NearestFilter, MeshDepthMaterial } = THREE;
globalThis.__koopLib = { THREE, SEOUL_DONGS: Dist.SEOUL_DONGS, assetUrl, segProj, mkEl, ldJ, svJ, n3, getSh, loadGlbGeometries, wanted, lifeText, FleetSpecs, T3: { DataTexture, RGBAFormat, FloatType, NearestFilter, MeshDepthMaterial } };
const { createNpcManager } = await import('../public/npc/npc.js');
const { farWalkers } = await import('./helpers/far-walkers.mjs');
// a camera for the citizens' out-of-view checks (borrowed people appear only where it does not look)
const camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.3, 3000); camera.position.set(st.pos.x, 1.7, st.pos.z); camera.lookAt(st.pos.x, 1.7, st.pos.z - 10); camera.updateMatrixWorld();
const npc = createNpcManager(scene, camera, () => null, manifest, () => 0, () => 0, streamer, coll, st, env, { mode: 'clear' }, () => false, () => {}, farWalkers);
await npc.readyPromise;


globalThis.__game.traffic = T;
import { waitTarget, WAIT_MAX, WAIT_HOLDBUS } from '../public/npc/regional-crowd.js';
{
  for (let hk = 0; hk < 50; hk++) for (let h = 0; h < 24; h += 0.5) { const n = waitTarget(h, hk * 7919); assert.ok(n >= 0 && n <= WAIT_MAX, 'target in range'); }
  const avg = h => { let s = 0; for (let hk = 0; hk < 200; hk++) s += waitTarget(h, hk * 7919); return s / 200; };
  assert.ok(avg(3) < 0.8 && avg(18) > 2 && avg(10.5) > avg(3), `more wait at 18 (${avg(18)}) than 10:30 (${avg(10.5)}) than 03 (${avg(3)})`);
  console.log('[PASS] 1. waiting by hour');
}
const { createKoreaStops } = await import('../public/props-ext/korea-stops.js');
const KS = createKoreaStops(scene);
for (let i = 0; i < 40 && !(scene.userData.xs?.length); i++) { KS.update(st.pos.x, st.pos.z); await new Promise(r => setTimeout(r, 30)); }
assert.ok(scene.userData.xs?.length > 10, 'regional stops loaded');
const { createBusStops } = await import('../src/props/bus-stops.js');
const BS = createBusStops({ scene, manifest, graph: T.graph, heightAt: () => 0, coverAt: () => 0, streamer, coll, isLowSpec: () => false, streetlights: { lamps: [], version: 1 } });
const step = () => { npc.update(1 / 30, st.pos, env.tod, 'clear'); T.update(1 / 30, st.pos, null, null); BS.update(1 / 30, st.pos, 'day'); };
const frames = async (n) => { for (let k = 0; k < n; k++) { step(); if (k % 30 === 29) await new Promise(r => setTimeout(r, 1)); } };
for (let i = 0; i < 10; i++) { await frames(30); await new Promise(r => setTimeout(r, 20)); }
const { pointAt } = await import('../public/traffic-ext/terminals.js');
const E = T.graph.edges, RB = T.stats().regionalBus;
// 2) shelters and stop points
const sh = [...(scene.userData.xsP || []).map(p => ({ ...p, k: 0 })), ...(scene.userData.xsK || [])];
assert.ok(sh.length >= 5, `shelters (${sh.length})`);
const stopsE = E.filter(e => e.kr && !e.dead && e.stopS >= 0).map(e => { const [x, z, fx, fz] = pointAt(e, e.stopS); return { e, x: x - fz * (e.w / 2 + 1.5), z: z + fx * (e.w / 2 + 1.5) }; });
const rows = sh.map(s => { let b = null, bd = 1e9; for (const q of stopsE) { const d = Math.hypot(q.x - s.x, q.z - s.z); if (d < bd) { bd = d; b = q; } } return { s, d: bd, on: !!b?.e.b }; });
// Keep the same definition of a served shelter in the road audit and
// during the drive. A nearby stop across a junction can be on a short
// edge whose first legal stop point is over 15 m past its shelter.
const servedEdges = new Set(stopsE.filter(q => q.e.b && sh.some(s => Math.hypot(q.x-s.x,q.z-s.z) < 15)).map(q => q.e.id));
const served = rows.filter(r => r.d < 15 && r.on);
assert.ok(served.length >= 0.85 * rows.length, `shelters within 15 m of a route stop (${served.length} / ${rows.length})`);
for (const q of stopsE) assert.ok(q.e.stopS >= 18 - 1e-9 && q.e.stopS <= Math.max(18, q.e.L - 7) + 1e-9, 'stop point 18 m from the edge start, 7 m from its end');
console.log(`[PASS] 2. ${sh.length} shelters (${scene.userData.xsP.length} city, ${sh.length - scene.userData.xsP.length} compact or pole), ${served.length} within 15 m of a route stop (median ${rows.map(r => r.d).sort((a, b) => a - b)[rows.length >> 1].toFixed(1)} m); ${RB.routes} routes, ${RB.stops} stops`);
// 3) by a served shelter
const sv = served.sort((a, b) => Math.hypot(a.s.x - X, a.s.z - Z) - Math.hypot(b.s.x - X, b.s.z - Z))[0].s;
{
  const tl = Math.hypot(sv.tx, sv.tz) || 1, nx = -sv.tz / tl, nz = sv.tx / tl;
  st.pos.set(sv.x + nx * 7, 0, sv.z + nz * 7); T.onTeleport(st.pos); camera.position.set(st.pos.x, 1.7, st.pos.z); camera.lookAt(sv.x, 1.2, sv.z); camera.updateMatrixWorld();
}
const roadD = (x, z) => { let best = 1e9; for (const e of E) { if (!e.kr || e.dead || Math.abs(e.mx - x) > 300 || Math.abs(e.mz - z) > 300) continue; const P = e.pts; for (let j = 0; j + 3 < P.length; j += 2) { const ax = P[j], az = P[j + 1], dx = P[j + 2] - ax, dz = P[j + 3] - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z) - e.w / 2); } } return best; };
const W = npc.shelterWait; assert.ok(W, 'shelter wait flow loaded');
const fleet = T.agents.filter(a => a.isBus && !a.c0);
assert.equal(T.cityBuses.length, fleet.length);
assert.ok(fleet.every((a,i) => a === T.cityBuses[i]), 'the bus list uses the actual traffic slots');
const calls = [], shortCalls = [], held = new Map(), over = [];
let inRoad = 0, waitSeen = 0, tSim = 0;
const ran = new Set(), reach = new Set();
for (const e of E) if (e.kr && !e.dead && e.nbs && Math.hypot(e.mx - st.pos.x, e.mz - st.pos.z) < 450) for (const k in e.nbs) reach.add(+k);
for (let k = 0; k < 30 * 360; k++) {
  step(); tSim = (k + 1) / 30; if (k % 30 === 29) await new Promise(r => setTimeout(r, 1));
  for (const a of T.agents) {
    const m = a.motion;
    if (!a.isBus || !a.active || !a.edge?.kr || m[2] <= 0 || !(a._dw > 0)) {
      held.delete(a);
      continue;
    }
    // Boarding and rear-door exits can extend both _dw and the countdown
    // after arrival. Only waiting for the shelter queue extends m[2] alone.
    const call = held.get(a);
    if (call && call.spawn === a.spawnN && call.door === a.doorAt) {
      over[call.index] = Math.max(over[call.index], tSim - call.start + m[2] - a._dw);
      continue;
    }
    held.set(a, { spawn: a.spawnN, door: a.doorAt, start: tSim, index: over.length });
    over.push(0);
    const dx = m[4] + m[7] * 4.2805 - m[8] * 1.95, dz = m[6] + m[8] * 4.2805 + m[7] * 1.95;
    let bd = 1e9;
    for (const s of sh) bd = Math.min(bd, Math.hypot(s.x - dx, s.z - dz));
    if (Math.hypot(m[4] - sv.x, m[6] - sv.z) < 140) {
      const e = a.edge;
      if (servedEdges.has(e.id)) calls.push(Math.round(bd));
      else {
        // Also check each unmatched call. It must be at the clamped
        // stop of this edge, with a shelter within the allowed setback.
        assert.ok(e.stopS === 18 || Math.abs(e.stopS - (e.L - 7)) < 1e-6, 'only a clamped stop may miss the shelter');
        assert.ok(Math.abs(m[0] - e.stopS) <= 3 && bd <= 18 + 8, 'short-edge call stays at the assigned stop');
        shortCalls.push(Math.round(bd));
      }
    }
  }
  if (k % 300 === 0) for (const a of T.agents) if (a.isBus && a.active && a.edge?.kr) ran.add(a.krt);
  if (k % 30 === 0) for (const q of W.spots) for (const a of q.line) if (a._rd === 10 && Math.hypot(a.x - a.st.x, a.z - a.st.z) < 0.5) { waitSeen = Math.max(waitSeen, q.line.length); if (roadD(a.x, a.z) < 0.3) inRoad++; }
}
const S3 = npc.countInView().shelters, R3 = npc.countInView().busRiders;
console.log(`[info] 6 min by the shelter: served calls ${calls.length}, clamped ${JSON.stringify(shortCalls)} (door to shelter ${JSON.stringify(calls.sort((a, b) => a - b))}); waiting ${JSON.stringify({ joined: S3.joined, boarded: S3.boarded, gaveUp: S3.gaveUp, maxWait: S3.maxWait, calls: S3.calls, perCall: S3.perCall })}; passers-by ${JSON.stringify({ calls: R3.calls, board: R3.board, alight: R3.alight })}`);
assert.ok(calls.length >= 2, `buses call at the shelters here (${calls.length})`);
// (a stop by an edge under 25 m snaps to the next edge, 18 m in: its bus stands past the shelter, Gwangju 예술의거리입구 31 m)
assert.ok(calls.filter(d => d <= 8).length >= calls.length * 0.7, `front door within 8 m of a shelter (${calls})`);
assert.ok(S3.maxWait >= 1 && S3.joined >= 3 && waitSeen >= 1, `people wait under the shelter (${S3.maxWait}, seen ${waitSeen})`);
assert.equal(inRoad, 0, 'waiters stand off the carriageway');
assert.ok(S3.calls >= 2 && S3.boarded >= 2, `waiters board calling buses (${S3.boarded} on ${S3.calls} calls)`);
assert.ok(over.every(v => v < WAIT_HOLDBUS + 1.5), `a bus holds at most ${WAIT_HOLDBUS} s (${over.map(v => v.toFixed(1))})`);
assert.ok([...reach].filter(k => ran.has(k)).length >= Math.min(reach.size, 12) * 0.6, `most estimated routes in reach run a bus (${[...reach].filter(k => ran.has(k)).length} of ${reach.size} within 450 m)`);
console.log(`[PASS] 3. ${[...reach].filter(k => ran.has(k)).length} of the ${reach.size} routes within 450 m ran a bus; ${calls.length} bus calls, doors by the shelter; up to ${S3.maxWait} waiting; ${S3.boarded} boarded from the shelter on ${S3.calls} calls, ${R3.board} passers-by, ${R3.alight} off`);
// Use two real walkers and control one boarding destination. A commuter
// can legitimately stay aboard at the first stop after a roster change.
{
  const h = globalThis.__game.hour;
  const walkers = npc.crowd.filter(a => a._cid && a.npc?.uuid && !a.ab && !a.st && !a._rd);
  const actor = walkers.find(a => a.activity !== 'commute_transit' &&
    !a.npc.plan?.some(([from,to,act]) => from <= h && h < to && act === 'commute_transit'));
  assert.ok(actor, 'a local walker without a scheduled ride is available');
  const commuter = walkers.find(a => a.npc.uuid !== actor.npc.uuid);
  assert.ok(commuter, 'a second local walker is available for a scheduled ride');
  const riders = [actor,commuter].map(a => [a,a.npc.uuid,a._cid]);
  const bus = {slot:2,active:true,isBus:true,len:11,spawnN:1,doorAt:1,_dw:10,
    edge:{kr:true,id:7},motion:[0,0,0,0,actor.x,0,actor.z,0,1]};
  const check = () => {
    for (const [a,id,slot] of riders) {
      assert.ok(npc.crowd.includes(a) && a._cid === slot && a.npc.uuid === id, 'same walker across roster changes');
      assert.equal([...npc.active, ...npc.crowd].filter(other => other.npc?.uuid === id).length, 1);
    }
  };
  check();
  globalThis.__game.traffic = {agents:[bus], graph:T.graph};
  // The route turns east after this stop. The current heading alone
  // would have the commuter step off here, 96 m short of work.
  const x = st.pos.x + 320, z = st.pos.z, workX = x + 96;
  const next = {kr:true,id:8,stopS:96,pts:[x,z,workX + 20,z]};
  bus.nf = bus.edge; bus.nx = next;
  const person = commuter.npc;
  const work = {lon:O.lon + workX / O.kx, lat:O.lat - z / O.kz};
  // Board first so a missing destination would send this passenger off
  // first. Restore the real profile before any weather or time updates.
  commuter.npc = {...person,plan:[[h,h+.5,'commute_transit','work']],anchors:{...person.anchors,work}};
  try { npc.rcFlows.ride.board(bus, commuter, tSim); }
  finally { commuter.npc = person; }
  npc.rcFlows.ride.board(bus, actor, tSim);
  st.pos.x += 320;
  bus.motion[4] = st.pos.x; bus.motion[6] = st.pos.z;
  npc.update(1 / 30, st.pos, env.tod, 'rain');
  check();
  assert.ok(actor.ab && actor._rd === 3, 'rider stays aboard away from the boarding tile');
  assert.ok(commuter.ab && commuter._rd === 3, 'commuter stays aboard away from the boarding tile');
  globalThis.__game.hour = 19;
  bus.doorAt++; bus.motion[2] = 10;
  for (let i = 0; i < 45; i++) npc.update(1 / 30, st.pos, env.tod, 'rain');
  assert.ok(!actor.ab && actor._rd === 2, 'rider steps off at the next rear door');
  assert.ok(Math.hypot(actor.x - st.pos.x, actor.z - st.pos.z) < 4);
  assert.ok(commuter.ab && commuter._rd === 3, 'commuter skips the stop before the turn');
  check();
  bus.motion[2] = 0;
  npc.update(1 / 30, st.pos, env.tod, 'clear');
  check();
  assert.ok(commuter.ab && commuter._rd === 3, 'commuter remains aboard after the doors close');
  bus.edge = next; bus.nf = bus.nx = null;
  bus.motion[4] = workX; bus.motion[7] = 1; bus.motion[8] = 0;
  bus.doorAt++; bus.motion[2] = 10;
  for (let i = 0; i < 45; i++) npc.update(1 / 30, st.pos, env.tod, 'clear');
  assert.ok(!commuter.ab && commuter._rd === 2, 'commuter steps off at the scheduled stop');
  assert.ok(Math.hypot(commuter.x - workX, commuter.z - z) < 4);
  check();
  globalThis.__game.traffic = T;
  console.log('[PASS] 4. Two riders survive the weather and tile changes and leave at different stops');
}
BS.dispose();
console.log('=== KOREA BUS SHELTERS TESTS PASSED ===');
process.exit(0);
