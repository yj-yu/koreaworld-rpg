import { CITIZEN_MS, AMBIENT_MS, farCrowdSampler, settleFarCrowd } from './helpers/crowd-budget.mjs';
import { sampled } from './helpers/coverage.mjs';
// [BLDG-B] Night beaches (lead request after gpu-a 1215: Gwangalli, Yeongildae and Haeundae at 20 h read as black slabs): beach floodlights
// lighting the sand, evening strollers on the sand and the promenade (ESTIMATED places, heights, spacing and crowd)
//   node tests/regional-beach-nights.mjs              (parent: runs the checks, spawns itself for the beach runs)
//   node tests/regional-beach-nights.mjs lamps LAT LON (child: floodlights and pools around a point)
//   node tests/regional-beach-nights.mjs LAT LON       (child: the citizens around a point, RES line)
//  1. public/npc/regional-crowd.js promChains: a beach line (beach 1) gets the promenade lanes and the SAND_D lanes on the sand (sand 1);
//     other lines keep the PROM_D lanes only; npc.js tags the promenades.json beaches
//  2. public/props/promenades.js floodlights at Haeundae, Gwangalli, Yeongildae (3 x 3 regional chunks, flat ground, the real street lamp
//     pool material): beach lines only, one glowing head (promenade-flood-heads) per floodlight, its sand pool (promenade-sand-pools)
//     13 x 10 m on the sea side, 6+ m out from the pole; the lamp heads and pools of the promenade lamps stay one per lamp (8 x 6 m);
//     hidden by day; 3+ floodlights and 3+ sand pools within 80 m of each point; dispose removes both meshes
//  3. the crowd at the three beach points (Wednesday and Friday 20 h): 12+ citizens within 80 m (5 to 7 before) and 4+ of them on the
//     sand; quiet at 23 h
//  4. public/traffic-ext/nightlife.js NIGHT_SPOTS 'Gwangalli' and 'Haeundae' (Yeongildae already there)
const POINTS = [['Haeundae', 35.1587, 129.1604], ['Gwangalli', 35.15359, 129.11949], ['Yeongildae', 36.0565, 129.3785]];
if (process.argv[2] === 'lamps') {
  const assert = (await import('node:assert/strict')).default, fs = await import('node:fs'), path = await import('node:path');
  const THREE = await import('three');
  const { WORKER_TABLES } = await import('../src/worker-tables.js');
  const { ChunkCollider } = await import('../src/streamer.js');
  const { ROOF_PALETTE, CHUNK_SIZE } = await import('../src/chunk-format.js');
  const { createKoreaStreamer } = await import('../src/korea-stream.js');
  const { setTrafficMeta, makePoolMat, makePoolMesh } = await import('../src/props/streetlights.js');
  const prom = JSON.parse(fs.readFileSync('public/props/promenades.json', 'utf8')), bike = JSON.parse(fs.readFileSync('public/traffic-ext/bike-paths.json', 'utf8'));
  const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
  const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
  const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  const origFetch = globalThis.fetch;
  const [SX, SZ] = toXZ(+process.argv[3], +process.argv[4]), TX = Math.floor(SX / CHUNK_SIZE), TZ = Math.floor(SZ / CHUNK_SIZE);
  const raws = [];
  globalThis.fetch = async url => {
    const s = String(url);
    if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
    if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
    const i = s.indexOf('korea/');
    if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
    return new Response(null, { status: 404 });
  };
  try {
    const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
    await kr.readyP;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { assert.ok(!manifest.chunks[`${TX + dx},${TZ + dz}`]); raws.push({ tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw }); }
  } finally { globalThis.fetch = origFetch; }
  let last, rr;
  const ready = new Promise(r => { rr = r; });
  globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
  globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
  globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
  let built;
  try {
    await import('../src/chunk-worker.js');
    self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
    await ready;
    built = raws.map(r => { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); return { tx: r.tx, tz: r.tz, coll: last.coll, roads: last.roadSegs }; });
  } finally { delete globalThis.self; globalThis.fetch = origFetch; }

  const sp = await import('../src/street-props.js');
  const PR = (await import('../public/props/promenades.js')).make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg });
  const cc = new ChunkCollider();
  for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
  function* ways(x, z) { const c = built.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
  const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
  const TM = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8'));
  setTrafficMeta(TM);
  const uGlow = { value: 0 }, mat = makePoolMat(uGlow, TM.led, TM.lightPoolFrag), { pools: slp } = makePoolMesh(10, mat, 'streetlight-pools');
  const scene = new THREE.Scene(); scene.add(slp);
  const layer = PR.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: () => 0, manifest: { origin: O, chunks: {} } }, { prom, bike });
  const pp = { x: SX, y: 0, z: SZ };
  const step = async n => { for (let f = 0; f < n; f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); } };
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) await step(1);
  const N = layer.night, lamps = layer.items.filter(it => it.lh), fl = layer.items.filter(it => it.fh);
  assert.equal(N.fheads.visible, false, 'day: flood heads hidden'); assert.equal(N.fheads.count, 0, 'day: not written');
  uGlow.value = 1; await step(2);
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  assert.equal(N.heads.count, lamps.length, 'one lamp head per promenade lamp'); assert.equal(N.pools.count, lamps.length, 'one 8 x 6 pool per lamp');
  for (let i = 0; i < N.pools.count; i++) { N.pools.getMatrixAt(i, M); M.decompose(P, Q, S); assert.ok(Math.abs(S.x / S.z - 8 / 6) < 1e-6, 'lamp pools 8 x 6'); }
  assert.equal(N.fheads.count, fl.length, 'one glowing head per floodlight'); assert.ok(fl.length === 0 || N.fheads.visible, 'night: flood heads drawn');
  assert.equal(N.spools.material, mat, 'sand pools on the street lamp pool material'); assert.equal(N.spools.count, fl.length, 'flat ground: one sand pool per floodlight');
  let near = 0, nearP = 0;
  for (let i = 0; i < N.spools.count; i++) {
    N.spools.getMatrixAt(i, M); M.decompose(P, Q, S);
    assert.ok(Math.abs(S.x - 13) < 1e-6 && Math.abs(S.z - 10) < 1e-6, 'sand pool 13 x 10 m');
    const h = fl[i], d = Math.hypot(P.x - h.x, P.z - h.z);
    assert.ok(d > 6 && d < 11, `sand pool ${d.toFixed(1)} m out from the head`);
    if (Math.hypot(P.x - SX, P.z - SZ) < 80) nearP++;
  }
  for (const h of fl) if (Math.hypot(h.x - SX, h.z - SZ) < 80) near++;
  const nearL = lamps.filter(h => Math.hypot(h.x - SX, h.z - SZ) < 80).length;
  uGlow.value = 0; await step(1);
  assert.equal(N.fheads.visible || N.spools.visible, false, 'day again: hidden');
  layer.dispose();
  assert.deepEqual(scene.children, [slp], 'dispose removes the flood heads and sand pools');
  console.log('LAMPS ' + JSON.stringify({ lamps: lamps.length, floods: fl.length, sandPools: fl.length, lamps80: nearL, floods80: near, sandPools80: nearP }));
  process.exit(0);
}
if (!process.argv[2]) {
  const assert = (await import('node:assert/strict')).default, fs = await import('node:fs'), { spawnSync } = await import('node:child_process');
  const M = await import('../public/npc/regional-crowd.js');
  // 1
  {
    const L = [{ P: [[0, 10], [400, 10]], water: 1 }], B = [{ ...L[0], beach: 1 }], ok = () => true, y = () => 0;
    const lanes = cs => [...new Set(cs.map(c => Math.round(c.p[1] - 10)))].sort((a, b) => a - b);
    const a = M.promChains(L, 0, 0, 500, ok, y), b = M.promChains(B, 0, 0, 500, ok, y);
    assert.deepEqual(lanes(a), M.PROM_D.map(Math.round).sort((p, q) => p - q), 'other lines: the promenade lanes only');
    assert.deepEqual(lanes(b), [...M.PROM_D, ...M.SAND_D].map(Math.round).sort((p, q) => p - q), 'beach lines: promenade and sand lanes');
    assert.ok(b.filter(c => c.sand).every(c => Math.round(c.p[1] - 10) >= 10) && b.some(c => c.sand) && !a.some(c => c.sand), 'sand pieces flagged');
    assert.ok(M.SAND_D.every(d => d >= 8 && d <= 20), 'sand lanes inside the narrowest sand (20 m)');
    const npc = fs.readFileSync('public/npc/npc.js', 'utf8');
    assert.ok(npc.includes("(pr?.beaches || []).map(b => ({ ...b, beach: 1 }))") && npc.includes("...(b.beach ? { beach: 1 } : {})"), 'npc.js tags the beach lines');
    console.log('[PASS] 1. sand lanes on the beach lines');
  }
  // 4
  {
    const NS = (await import('../public/traffic-ext/nightlife.js')).NIGHT_SPOTS;
    for (const n of ['Gwangalli', 'Haeundae', 'Yeongildae']) assert.ok(NS.some(q => q[0] === n), `${n} in NIGHT_SPOTS`);
    console.log('[PASS] 4. Gwangalli and Haeundae night spots');
  }
  const kid = (...a) => { const r = spawnSync(process.execPath, [process.argv[1], ...a.map(String)], { encoding: 'utf8', maxBuffer: 1 << 26 }); return r; };
  // 2
  const lampRes = [];
  for (const [name, la, lo] of POINTS) {
    const r = kid('lamps', la, lo), m = /^LAMPS (.*)$/m.exec(r.stdout || '');
    assert.ok(m, `${name} lamps: ${(r.stderr || '').slice(-1500)}`);
    const R = JSON.parse(m[1]);
    assert.ok(R.floods80 >= 3 && R.sandPools80 >= 3, `${name}: ${R.floods80} floodlights, ${R.sandPools80} sand pools within 80 m`);
    lampRes.push(`${name} ${R.lamps80} lamps + ${R.floods80} floods (${R.sandPools80} sand pools) within 80 m`);
  }
  console.log('[PASS] 2. floodlights: ' + lampRes.join(', '));
  // 3
  const crowd = [];
  // Keep every light layout and the full measurement window. Sampled runs only
  // need one representative beach to exercise the shared crowd simulation.
  const sites = sampled ? POINTS.slice(0, 1) : POINTS;
  for (const [name, la, lo] of sites) {
    const r = kid(la, lo), m = /^RES (.*)$/m.exec(r.stdout || '');
    assert.ok(m, `${name} crowd: ${(r.stderr || '').slice(-1500)}`);
    const R = JSON.parse(m[1]);
    for (const k of ['3 20', '5 20']) { assert.ok(R[k].in80 + R[k].far80 >= 12, `${name} ${k}: ${R[k].in80} + ${R[k].far80} far within 80 m`); assert.ok(R[k].sand80 >= 4, `${name} ${k}: ${R[k].sand80} on the sand within 80 m`); }
    assert.ok(R['3 23'].in80 <= 3, `${name}: quiet at 23 h`);
    for (const v of Object.values(R)) assert.ok(v.ms < CITIZEN_MS && !(v.amb >= AMBIENT_MS), `${name}: ${v.ms} ms a frame (far crowd ${v.amb} ms, own budget ${AMBIENT_MS})`);
    crowd.push(`${name} 20 h ${R['3 20'].in80} within 80 m (${R['3 20'].sand80} on the sand)`);
  }
  console.log('[PASS] 3. crowd: ' + crowd.join(', '));
  console.log('=== REGIONAL BEACH NIGHTS TESTS PASSED ===');
  process.exit(0);
}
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
const LAT = +process.argv[2], LON = +process.argv[3], X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz, TX = Math.floor(X / CHUNK_SIZE), TZ = Math.floor(Z / CHUNK_SIZE);
// files from public/ for every fetch (relative, ./, or file:// under public)
const __f0 = globalThis.fetch;
const fileFetch = async url => {
  { const s = String(url); if (s.startsWith('https://tiles.openfreemap.org/')) { const f = path.join('/tmp/claude-1000/s/479422946107/scratchpad/rt/mvt', s.replace(/[^a-z0-9]+/gi, '_')); if (!fs.existsSync(f)) { const r = await __f0(s, { headers: { 'user-agent': 'map-client' } }); if (!r.ok) return { ok: false, status: r.status }; fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); } const b = fs.readFileSync(f); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } }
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
const { createRegionalCrowd } = await import('../public/npc/regional-crowd.js');
const RC = createRegionalCrowd({}, (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz]);
// a camera for the citizens' out-of-view checks (borrowed people appear only where it does not look)
const camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.3, 3000); camera.position.set(st.pos.x, 1.7, st.pos.z); camera.lookAt(st.pos.x, 1.7, st.pos.z - 10); camera.updateMatrixWorld();
let lowSpec = process.env.NPC_LOW_BOOT === '1';
const npc = createNpcManager(scene, camera, () => null, manifest, () => 0, () => 0, streamer, coll, st, env, { mode: 'clear' }, () => lowSpec, () => {}, farWalkers);
await npc.readyPromise;
// 3) the citizen manager at the scene
let tNpc = 0, nNpc = 0;
// the far street crowd (ambient-crowd.js) is its own tier with its own budget: the citizen budget below is the near tier
let aNpc = 0; const ambT = () => npc.ambient?.spent?.() || 0;
const frames = async (n) => { for (let k = 0; k < n; k++) { const t0 = performance.now(); npc.update(1 / 30, st.pos, env.tod, 'clear'); tNpc += performance.now() - t0; nNpc++; T.update(1 / 30, st.pos, null, null); if (k % 30 === 29) await new Promise(r => setTimeout(r, 1)); } };

// Prime the manager at its initial 10:00 before switching time of day.
// Every sampled hour then gets the same 360 settling and 330 measured
// frames. Keep the cold cost visible separately from the steady-state budget.
await frames(600);
const cold = { near: +((tNpc - ambT()) / nNpc).toFixed(3), far: +(ambT() / nNpc).toFixed(3) };
console.log('COLD ' + JSON.stringify(cold));
const res = {};
for (const [wd, h] of [[3, 14], [3, 20], [5, 20], [3, 23]]) {
  globalThis.__game.weekday = wd; globalThis.__game.hour = h; env.tod = h >= 19 || h < 6 ? 'night' : 'noon';
  await frames(30 * 12);
  tNpc = nNpc = 0; aNpc = ambT(); const ab = farCrowdSampler(ambT);
  let s = 0, s80 = 0, f80 = 0, sp = 0, sd = 0, sd80 = 0, n = 0; for (let k = 0; k < 6; k++) { await frames(30); ab.mark(30); const L = npc.crowd.filter(a => !a.ab); s += L.length; s80 += L.filter(a => Math.hypot(a.x - st.pos.x, a.z - st.pos.z) < 80).length; sp += L.filter(a => a.ch?.pr).length; sd += L.filter(a => a.ch?.sand).length; sd80 += L.filter(a => a.ch?.sand && Math.hypot(a.x - st.pos.x, a.z - st.pos.z) < 80).length;
    // the far crowd (ambient-crowd.js) walks the same beach and sand lines: a longer beach spreads the near citizens thinner, the far walkers fill in
    const S = npc.ambient?.sim; if (S) for (let i = 0; i < S.N; i++) if (S.ch[i] && S.fade[i] > .5 && Math.hypot(S.x[i] - st.pos.x, S.z[i] - st.pos.z) < 80) { f80++; if (S.ch[i].sand) sd80++; }
    n++; }
  await settleFarCrowd(ab, () => frames(30), { get: () => [tNpc, nNpc, aNpc], set: (t, n, a) => { tNpc = t; nNpc = n; aNpc = a; } });
  const r = npc.countInView().regional;
  if (h === 20 && wd === 3) { const c = npc.countInView(); console.log('CIV ' + JSON.stringify({ walkNets: c.walkNets, walkChains: c.walkChains, crowdWanted: c.crowdWanted, cands: c.cands, rejected: c.rejected, hidden: c.hidden, active: c.active })); }
  let tx = 0; for (let k = 0; k < 10; k++) { await frames(15); tx += T.agents.filter(q => q.active && !q.off && q.kind === 'taxi' && Math.hypot(q.motion[4] - st.pos.x, q.motion[6] - st.pos.z) < 300).length; }
  const f0 = +RC.at(st.pos.x, st.pos.z, h, 11, undefined).f.toFixed(4);
  res[wd + ' ' + h] = { people: Math.round(s / n), in80: Math.round(s80 / n), far80: Math.round(f80 / n), prom: Math.round(sp / n), sand: Math.round(sd / n), sand80: Math.round(sd80 / n), taxi300: +(tx / 10).toFixed(1), ms: +((tNpc - ambT() + aNpc) / nNpc).toFixed(3), amb: ab.ms(), ambTries: ab.windows.length, ambAvg: +((ambT() - aNpc) / nNpc).toFixed(3), f: +r?.f?.toFixed(2), f0, cap: r?.cap, night: r?.night, down: r?.down };
}
console.log('RES ' + JSON.stringify(res));
process.exit(0);
