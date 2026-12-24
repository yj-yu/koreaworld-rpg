import { sampled } from './helpers/coverage.mjs';
// The evening walk home (public/npc/regional-crowd.js HOME_SHARE, homePath, homeOn, homeward, metroUpRate; npc.js rcEnv): people
// who come up from a metro exit or step off a regional bus walk on along the roads to a lane and go in out of view.
// Real regional scene (worker-built chunks, real ChunkCollider, regional stops and shelters, metro canopies), real traffic and citizen
// managers, no browser (harness of tests/korea-bus-shelters.mjs).
//   node tests/korea-evening-home.mjs [lat lon]   (default Seomyeon, Busan; the default run also runs Daegu Myeongdeok 35.8569 128.5927)
//  1. pure: HOME_SHARE most 18:00 to 21:59, fewer after 22:00, none 06:00 to 16:59; metroUpRate keeps the full rate to 21:30 on
//     weekdays (the way down unchanged)
//  2. the player 22 m from the nearest metro exit, looking at it, Wednesday: 19:00 8 min, 23:00 6 min, 13:00 4 min. At 19:00 people
//     walk home from the exit and the bus stops (several, most of them reach a lane; no way under a roof for more than 3 m running,
//     and off the lanes on the carriageway only in short runs of 12 m or less away from the pedestrian lights, walking 60 m or more on average,
//     some seen walking); at 23:00 fewer; at 13:00 none; nobody walking home is hidden in view; the way search runs a slice a frame
// Run: node tests/korea-evening-home.mjs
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
const LAT = +(process.argv[2] || 35.1565), LON = +(process.argv[3] || 129.0590), PLACE = process.argv[2] ? `${LAT}, ${LON}` : 'Seomyeon', X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz, TX = Math.floor(X / CHUNK_SIZE), TZ = Math.floor(Z / CHUNK_SIZE);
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

globalThis.__game.traffic = T;
globalThis.__game.weekday = 3;
const RC = await import('../public/npc/regional-crowd.js');
// 1) pure
{
  const s = RC.homeShare;
  for (let h = 6; h < 17; h++) assert.equal(s(h + 0.5), 0, `no walk home at ${h}`);
  for (const h of [18, 19, 20, 21]) assert.ok(s(h + 0.5) >= 0.75, `walk home at ${h}`);
  assert.ok(s(22.5) < s(21.5) && s(23.5) < s(22.5), 'fewer after 22:00');
  assert.ok(s(NaN) === 0 && s(undefined) === 0, 'no hour: off');
  assert.ok(RC.metroUpRate(20.5, false) > 2 * RC.metroRate(20.5, false) && RC.metroUpRate(20.5, true) === RC.metroRate(20.5, true) && RC.metroUpRate(8, false) === RC.metroRate(8, false) && RC.metroUpRate(22, false) === RC.metroRate(22, false), 'the way up keeps the full rate to 21:30 on weekdays');
  console.log(`[PASS] 1. home share by hour: ${[17, 18, 19, 20, 21, 22, 23, 0, 1].map(h => `${h}:00 ${s(h + 0.5)}`).join(', ')}; up at 20:30 ${RC.metroUpRate(20.5, false).toFixed(2)} a minute (down ${RC.metroRate(20.5, false).toFixed(2)})`);
}
// Count work between yields without using a wall clock. The nearest eligible lane is
// exactly HOME_MIN away. The old snap and destination scans read the whole graph at once.
{
  let reads = 0;
  const edges = Array.from({ length: 1024 }, (_, id) => ({
    id, u: id, v: id + 1, kr: true, c: 4, w: 4, L: 32,
    get mx() { reads++; return id * 32 + 16; }, mz: 0, pts: [id * 32, 0, id * 32 + 32, 0],
  }));
  const graph = { edges }, open = () => 0;
  for (const pass of ['cold', 'warm']) {
    const it = RC.homeSearch(graph, 0, 1, 1, open);
    let r, total = 0;
    do {
      reads = 0;
      r = it.next();
      total += reads;
      assert.ok(reads <= 256, `${pass} search read ${reads} edge centres without yielding`);
    } while (!r.done);
    if (pass === 'warm') assert.ok(total <= 20, 'a second rider rescanned distant roads');
    assert.deepEqual(r.value.pts.slice(0, 2), [0, 1]);
    assert.equal(r.value.e, edges[2], 'the lane exactly 80 m away is eligible');
    assert.deepEqual(r.value.g, [80, 1]);
  }
  // A different exit at the far side of the same cell still has its own destinations.
  const other = RC.homePath(graph, 254, 1, 1, open);
  assert.deepEqual(other.g, RC.homePath({ edges }, 254, 1, 1, open).g);
}
// A wide road with no usable curb. Count collision probes between generator yields.
{
  const edges = [0, 1].map(id => ({
    id, u: id, v: id + 1, kr: true, c: id ? 4 : 1, w: id ? 4 : 26, L: 64,
    mx: id * 64 + 32, mz: 0, pts: [id * 64, 0, id * 64 + 64, 0],
  }));
  let probes = 0, peak = 0, r;
  const it = RC.homeSearch({ edges }, 0, 1, 1, () => { probes++; return -2; });
  do {
    probes = 0;
    r = it.next();
    peak = Math.max(peak, probes);
  } while (!r.done);
  assert.equal(r.value, null);
  assert.ok(peak > 0 && peak <= 2, `blocked sidewalk checked ${peak} points without yielding`);
}
// stops, shelters and metro canopies
const { createKoreaStops } = await import('../public/props-ext/korea-stops.js');
const KS = createKoreaStops(scene);
for (let i = 0; i < 40 && !(scene.userData.xs?.length); i++) { KS.update(st.pos.x, st.pos.z); await new Promise(r => setTimeout(r, 30)); }
const { createBusStops } = await import('../src/props/bus-stops.js');
const BS = createBusStops({ scene, manifest, graph: T.graph, heightAt: () => 0, coverAt: () => 0, streamer, coll, isLowSpec: () => false, streetlights: { lamps: [], version: 1 } });
const ME = await import('../public/props-ext/metro-entrances.js');
// no canvas here: the exit signs are skipped, the canopies and stair mouths are placed
const od = globalThis.document; globalThis.document = { ...od, createElement: () => ({ getContext: () => null }) };
const MEa = ME.createMetroEntrances({ THREE }, scene, () => 0);
for (let k = 0; k < 40 && !MEa.count; k++) { MEa.update(st.pos.x, st.pos.z); await new Promise(r => setTimeout(r, 20)); }
globalThis.document = od;
const MX = scene.userData.mx || [];
assert.ok(MX.length >= 2, `metro exits placed (${MX.length})`);
// the player 22 m out from the nearest exit, looking back at its mouth
const m0 = MX.map(m => [Math.hypot(m.mx - X, m.mz - Z), m]).sort((a, b) => a[0] - b[0])[0][1], fx = -Math.sin(m0.yaw), fz = -Math.cos(m0.yaw);
st.pos.set(m0.mx + fx * 22, 0, m0.mz + fz * 22);
const aim = () => { camera.position.set(st.pos.x, 1.7, st.pos.z); camera.lookAt(m0.mx, 1.7, m0.mz); camera.updateMatrixWorld(); };
aim();
const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), V = new THREE.Vector3();
fr.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
const inView = a => Math.hypot(a.x - camera.position.x, a.z - camera.position.z) <= 70 && fr.containsPoint(V.set(a.x, camera.position.y, a.z));
let upT = [];
const step = () => { const t0 = performance.now(); npc.update(1 / 30, st.pos, env.tod, 'clear'); upT.push(performance.now() - t0); T.update(1 / 30, st.pos, null, npc); BS.update(1 / 30, st.pos, 'day'); aim(); };
const F = npc.rcFlows;
const tot = () => { const a = F.metro.stats, b = F.ride.stats; return { home: (a.home | 0) + (b.home | 0), homeIn: (a.homeIn | 0) + (b.homeIn | 0), up: a.up, alight: b.alight }; };
const run = async (h, sec) => {
  globalThis.__game.hour = h;
  const t0 = tot(), done = new Set(), ways = new Set(); upT = [];
  let prev = new Set(), pop = 0, seenF = 0, maxD = 0, sumD = 0;
  const lastD = new Map();
  for (let k = 0; k < sec * 30; k++) {
    step(); if (k % 30 === 29) await new Promise(r => setTimeout(r, 1));
    const cur = new Set([...F.metro.homers, ...F.ride.homers].map(w => w.a));
    for (const w of [...F.metro.homers, ...F.ride.homers]) {
      const a = w.a; ways.add(w.w.pts);
      if (inView(a)) seenF++;
      const dd = Math.hypot(a.x - w.x0, a.z - w.z0); maxD = Math.max(maxD, dd); lastD.set(a, dd);
    }
    for (const a of prev) if (!cur.has(a)) { done.add(a); sumD += lastD.get(a) || 0; if (a.ab && inView(a)) pop++; }
    prev = cur;
    // End the peak sample only after actual arrivals. Keep proportional
    // off-peak windows so fewer evening trips cannot pass on a tiny sample.
    if (sampled && h === 19 && k % 30 === 29 && done.size >= 3 && seenF >= 600 &&
        tot().home - t0.home >= 6 && tot().homeIn - t0.homeIn >= 0.6 * done.size &&
        sumD >= 60 * done.size) {
      sec = (k + 1) / 30;
      break;
    }
  }
  const t1 = tot(), n = t1.home - t0.home, fin = t1.homeIn - t0.homeIn, uT = upT.slice().sort((a, b) => a - b), upAvg = uT.reduce((a, b) => a + b, 0) / uT.length, upP99 = uT[Math.floor(uT.length * 0.99)];
  // every way home, sampled every 1 m: under a roof at most 3 m running; off the lanes (class 4 surfaces) on the carriageway only in runs
  // of 12 m or less with no pedestrian light
  let smp = 0, off = 0, len = 0, roof = 0, rr = 0, run = 0, runMax = 0, litRun = 0;
  const LS = []; for (const e of T.graph.edges) if (e.kr && !e.dead && e.c >= 4 && Math.hypot(e.mx - st.pos.x, e.mz - st.pos.z) < 700) for (let i = 0; i + 3 < e.pts.length; i += 2) LS.push([e.pts[i], e.pts[i + 1], e.pts[i + 2], e.pts[i + 3], e.w / 2 + 0.5]);
  const onLane = (x, z) => LS.some(([ax, az, bx, bz, r]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z) <= r; });
  for (const P of ways) for (let i = 2; i < P.length; i += 2) { const L = Math.hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1]); len += L; for (let t = 0; t < L; t += 1) { const x = P[i - 2] + (P[i] - P[i - 2]) * t / L, z = P[i - 1] + (P[i + 1] - P[i - 1]) * t / L; smp++; if (coll.roofAt(x, z, 1 / 0) > -1e8) { rr++; roof = Math.max(roof, rr); } else rr = 0; if (coll.kindAt(x, z) === 1 && !(coll.sidewalkAt(x, z, 2) > -1e8) && !onLane(x, z)) { off++; run++; runMax = Math.max(runMax, run); if (T.pedLight(x, z)) litRun++; } else run = 0; } }
  const r = { h, sec, n, fin, done: done.size,  mean: done.size ? sumD / done.size : 0, maxD, seen: seenF / 30, pop, upAvg, upP99, off: smp ? off / smp : 0, roof, runMax, litRun, wayLen: ways.size ? len / ways.size : 0, up: t1.up - t0.up, alight: t1.alight - t0.alight };
  console.log(`[info] ${PLACE} ${h}:00 ${sec} s: up from the exits ${r.up}, off the buses ${r.alight}; walked home ${n} (finished ${r.done}, at the lane goal ${fin}), ways ${r.wayLen.toFixed(0)} m long on average (${(r.off * 100).toFixed(1)} % on the carriageway, longest run ${runMax} m, ${litRun} m of it under a light; longest under a roof ${roof} m), mean ${r.mean.toFixed(0)} m from the start when hidden, furthest ${maxD.toFixed(0)} m, seen walking home ${r.seen.toFixed(0)} s, hidden in view ${pop}; citizens update ${upAvg.toFixed(2)} ms a frame (p99 ${upP99.toFixed(2)}), longest search slice ${(Math.max(F.metro.stats.homeMsMax || 0, F.ride.stats.homeMsMax || 0)).toFixed(2)} ms`);
  return r;
};
for (let i = 0; i < 10; i++) { for (let k = 0; k < 30; k++) step(); await new Promise(r => setTimeout(r, 20)); }
const e = await run(19, 480);
const n = await run(23, Math.ceil(e.sec * 0.75)), d = await run(13, Math.ceil(e.sec / 2));
assert.ok(e.n >= 6, `${PLACE} 19:00: people walk home (${e.n})`);
assert.ok(e.done >= 3 && e.fin >= 0.6 * e.done, `${PLACE} 19:00: most reach the lane (${e.fin} of ${e.done} done)`);
assert.ok(e.mean >= 60, `${PLACE} 19:00: they walk on (mean ${e.mean.toFixed(0)} m)`);
assert.ok(e.seen >= 20, `${PLACE} 19:00: seen walking home (${e.seen.toFixed(0)} s)`);
assert.ok(n.n < e.n, `${PLACE}: fewer at 23:00 (${n.n} against ${e.n})`);
assert.equal(d.n, 0, `${PLACE}: nobody walks home at 13:00`);
for (const r of [e, n, d]) { assert.equal(r.pop, 0, `${PLACE} ${r.h}:00: nobody walking home hidden in view`); assert.ok(r.roof <= 4 && r.runMax <= 13 && r.litRun === 0 && r.off <= 0.15, `${PLACE} ${r.h}:00: ways (roof ${r.roof} m, carriageway ${(r.off * 100).toFixed(1)} %, longest run ${r.runMax} m, under a light ${r.litRun} m)`); }
// the search runs HOME_MS a frame (one step may run over: 3 ms here; 8 ms allows for a loaded machine)
const slice = Math.max(F.metro.stats.homeMsMax || 0, F.ride.stats.homeMsMax || 0);
assert.ok(slice < 8, `${PLACE}: the longest search slice ${slice.toFixed(2)} ms`);
console.log(`[PASS] 2. ${PLACE}: evening walk home from the metro exit and the bus stops`);
if (!sampled && !process.argv[2]) {
  const { execFileSync } = await import('node:child_process');
  const o = execFileSync(process.execPath, [process.argv[1], '35.8569', '128.5927'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  process.stdout.write(o.split('\n').filter(l => /^\[(info|PASS) [2i]|^\[info\]/.test(l)).join('\n') + '\n');
  assert.ok(/\[PASS\] 2\./.test(o), 'Daegu run passes');
}
console.log('=== KOREA EVENING HOME TESTS PASSED ===');
process.exit(0);
