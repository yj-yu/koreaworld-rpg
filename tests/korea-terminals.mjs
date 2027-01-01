// Regional intercity bus terminals (public/traffic-ext/terminals.js with src/traffic/index.js; queues: public/npc/regional-crowd.js
// createTerminalFlow via public/npc/npc.js). Real regional scene by Dongdaegu (worker-built chunks, real ChunkCollider), real citizen and
// traffic managers, no browser (harness of tests/perf-guard-regional.mjs).
//  1. pure parts: service hours, timetable slots, the stand (alight then the next slot), terminal stops in world space with names the
//     coach planner takes;
//  2. Wednesday 10:00, 8 min by the terminal: a bay at the Dongdaegu terminal, coaches stand and depart only on their slots, stands
//     at most ALIGHT + hw; a queue forms on the pavement (slots off the carriageway), people board before departures and step off
//     arriving coaches;
//     Where real coach routes are laid (Dongdaegu) the bay is the real stop most of them leave from: every coach there runs a real route,
//     stands STAND s, and the queue boards it;
//  3. 02:00: estimated coaches off (no timed stand at a bay), no bays, the queue given back.
// Run: node tests/korea-terminals.mjs
import assert from 'node:assert/strict';
import './terminal-coach-calls.mjs';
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
const LAT = +(process.argv[2] || 35.8781), LON = +(process.argv[3] || 128.6293), X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz, TX = Math.floor(X / CHUNK_SIZE), TZ = Math.floor(Z / CHUNK_SIZE);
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
  roadSegsAround: () => [],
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
const element = () => ({ style: {}, classList: { toggle() {} }, appendChild() {}, querySelector: element, remove() {}, addEventListener() {}, blur() {} });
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

import { createTerminals, TERMINALS, SERVICE, ALIGHT, STAND, inService, nextSlot, standFor, terminalStops, pointAt } from '../public/traffic-ext/terminals.js';
// 1) pure parts
{
  assert.ok(!inService(5.4) && inService(5.5) && inService(23.4) && !inService(23.5) && !inService(2), 'service 05:30 to 23:30');
  assert.equal(nextSlot(100, 60, 7), 127); assert.equal(nextSlot(127, 60, 7), 127); assert.equal(nextSlot(128, 60, 7), 187);
  for (const t of [0, 13.2, 59.9, 333]) for (const hw of [60, 75]) { const d = standFor(t, hw, 11); assert.ok(d >= ALIGHT - 1e-9 && d < ALIGHT + hw, `stand ${d}`); const r = ((t + d - 11) % hw + hw) % hw; assert.ok(r < 1e-6 || hw - r < 1e-6, 'leaves on a slot'); }
  const S = terminalStops(O);
  assert.equal(S.length, TERMINALS.length);
  for (const [i, st] of S.entries()) { assert.ok(/(시외|고속|종합|공용|버스)\s*터미널/.test(st.name) && !/화물|여객|사거리|공항|구터미널/.test(st.name), 'planner takes the name'); assert.ok(Math.abs(O.lat - st.z / O.kz - TERMINALS[i].lat) < 1e-9); }
  const [px, pz, fx, fz] = pointAt({ pts: [0, 0, 10, 0, 10, 10] }, 15); assert.ok(Math.abs(px - 10) < 1e-9 && Math.abs(pz - 5) < 1e-9 && Math.abs(fz - 1) < 1e-9 && Math.abs(fx) < 1e-9);
  console.log('[PASS] 1. service hours, slots, stand = alight then the next slot, terminal stops');
}
// A replan or a second coach in the next lane must not take over boarding.
// Even once the doors close, leave room for both half lengths and the gap.
{
  const tb = createTerminals();
  const e = { ts: 30, tn: TERMINALS[0].n, pts: [0, 0, 100, 0] };
  const coach = (s, len) => ({ active: true, spawnN: 1, edge: e, len, maxSpeed: 22, motion: [s, 0, 0, 0, s, 0, 0, 1, 0] });
  const first = coach(29, 12), second = coach(16.5, 10);
  tb.plan([e], 0);
  const bay = tb.bays.get(e);
  assert.equal(tb.approach(first, e), Infinity);
  const until = 36 + tb.dwell(first, e, 36);
  tb.plan([e], 0);
  assert.equal(tb.bays.get(e), bay);
  assert.equal(tb.approach(second, e), 0);
  tb.update(until, 10, 0, 0);
  assert.equal(tb.stats.departures, 1);
  assert.equal(tb.approach(second, e), 0);
  assert.equal(tb.approach(first, e), first.maxSpeed);
  first.motion[0] += 4;
  assert.ok(tb.approach(second, e) > 0 && tb.approach(second, e) < Infinity);
  first.motion[0] = 43;
  assert.equal(tb.approach(second, e), Infinity);
  first.motion[0] = 29; first.spawnN++;
  assert.equal(tb.approach(second, e), Infinity);
}
const frames = async (n) => { for (let k = 0; k < n; k++) { npc.update(1 / 30, st.pos, env.tod, 'clear'); T.update(1 / 30, st.pos, null, null); if (k % 30 === 29) await new Promise(r => setTimeout(r, 1)); } };
for (let i = 0; i < 10; i++) { await frames(30); await new Promise(r => setTimeout(r, 20)); }
// 2) daytime by the terminal
{
  const TB = T.terminals; assert.ok(TB, 'terminals module loaded');
  // the terminal nearest the scene (Dongdaegu by default; others by lat lon arguments)
  const TN = TERMINALS.map(t => [Math.hypot(t.lat - LAT, t.lon - LON), t]).sort((p, q) => p[0] - q[0])[0][1];
  // where real coach routes are laid, its bays are the real stops of those routes: the one by the terminal that most of them leave from
  const S0 = T.busService, tx = (TN.lon - O.lon) * O.kx, tz = (O.lat - TN.lat) * O.kz, real = S0?.passes.some(p => p.coach);
  const leaving = b => S0.passes.filter(p => p.coach && p.stop.get(b.e)?.i === 0).length;
  const bay = real ? [...TB.bays.values()].filter(b => b.real && Math.hypot(b.cx - tx, b.cz - tz) < 300).sort((a, b) => leaving(b) - leaving(a))[0] : [...TB.bays.values()].find(b => b.name === TN.n);
  assert.ok(bay, `bay at ${TN.n} (bays: ${[...TB.bays.values()].map(b => b.name).join(', ')})`);
  // stand by the bay
  st.pos.set(bay.x + bay.rx * 6, 0, bay.z + bay.rz * 6); T.onTeleport(st.pos);
  // look at the bay from 6 m behind the queue line
  camera.position.set(st.pos.x, 1.7, st.pos.z); camera.lookAt(bay.x, 1.2, bay.z); camera.updateMatrixWorld();
  const roadD = (x, z) => { const P = bay.e.pts; let best = 1e9; for (let j = 0; j + 3 < P.length; j += 2) { const ax = P[j], az = P[j + 1], bx = P[j + 2], bz = P[j + 3], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return best; };
  if (real) assert.ok(leaving(bay) >= 3, `real coach routes leave from ${bay.name} (${leaving(bay)})`);
  const calls = new Map();
  let maxQ = 0, offRoad = true, qSeen = 0, coachSeen = 0;
  for (let k = 0; k < 8 * 60; k++) {
    const standing = bay.coach;
    if (standing) calls.set(standing.t0, { no: S0?.of(standing.ag)?.no, takes: standing.takes, drops: standing.drops });
    await frames(30);
    if (standing && standing.ag.spawnN === standing.n && standing.ag.active && standing.ag.edge === bay.e &&
        T.getSignalState().simTime < standing.until)
      assert.equal(bay.coach === standing, true, 'coach retains its bay until departure');
    const q = npc.crowd.filter(a => a._rd === 6 && a.st && !a.ab && Math.hypot(a.x - a.st.x, a.z - a.st.z) < 0.2);
    qSeen = Math.max(qSeen, q.length);
    for (const a of q) if (roadD(a.x, a.z) < (bay.e.w || 7) / 2 + 0.5) offRoad = false;
    if (bay.left >= 0) coachSeen++;
  }
  const S = T.stats().terminals;
  const tf = npc.terminalFlow;
  console.log(`[info] 8 min at ${bay.name}: traffic ${JSON.stringify(S)}; queue standing up to ${qSeen}; coach standing ${coachSeen} s of 480; flow ${JSON.stringify(tf && { ...tf.stats, departures: tf.stats.departures.slice(-8) })}`);
  assert.ok(S.departures >= 2, 'coaches depart');
  assert.equal(S.onSlot, S.departures, real ? 'every coach stands its full time' : 'every departure on a slot');
  assert.ok(S.maxStand <= (real ? STAND : ALIGHT + bay.hw) + 0.01, 'no longer stand than planned');
  assert.ok(tf && tf.stats.maxQueue >= 3 && qSeen >= 3, 'a queue forms');
  if (real) {
    console.log(`[info] coaches at ${bay.name}: ${[...calls.values()].map(c => c.no + (c.takes ? '' : ' (ends here)')).join(', ')}`);
    assert.ok([...calls.values()].every(c => c.no), 'every coach at the bay runs a real route');
  }
  assert.ok(offRoad, 'queue on the pavement, off the carriageway');
  assert.ok(tf.stats.boarded >= 3 && tf.stats.alighted >= 4, 'people board and step off');
  console.log(`[PASS] 2. ${bay.name}: ${S.departures} departures all on time (stand up to ${S.maxStand.toFixed(0)} s), queue up to ${qSeen}, ${tf.stats.boarded} boarded, ${tf.stats.alighted} stepped off`);
}
// 3) night
{
  globalThis.__game.hour = 2;
  // a coach already out drives on until it is out of view and 200 m away (as any car switched off); none stands at a bay any more
  await frames(30 * 60);
  // the last arrivals, already queued behind a standing coach at 02:00, still pull in, let people off and leave
  for (let i = 0; i < 24 && T.agents.some(a => a.hw && a.active); i++) await frames(30 * 5);
  assert.ok(!T.agents.some(a => a.hw && a.active), 'the last coaches have left within three minutes');
  const n0 = T.stats().terminals.stands;
  await frames(30 * 120);
  const hw = T.agents.filter(a => a.hw);
  // coaches of real routes keep their one a minute through the night (the default pace), only without a queue; the estimated ones stop
  assert.ok(T.busService?.coach ? T.coaches.every(a => a.isBus !== a.hw) : hw.length, 'each coach runs either a real route or the estimated service');
  assert.ok(hw.every(a => a.off), 'estimated coaches off at 02:00');
  assert.equal(T.stats().terminals.stands, n0, 'no coach stands at a bay at night');
  assert.equal(scene.userData.tb?.length | 0, 0, 'no bays published');
  assert.equal(npc.crowd.filter(a => a._rd === 6).length, 0, 'queue given back');
  console.log('[PASS] 3. 02:00: estimated coaches off, no stands, no bays, queue given back');
}
npc.dispose?.(); T.dispose?.();
console.log('=== KOREA TERMINALS TESTS PASSED ===');
process.exit(0);
