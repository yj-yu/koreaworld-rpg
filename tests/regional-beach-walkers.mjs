// [BLDG-B] Evening walkers on the regional beach promenades (gpu-a shots-1214-g: Gangneung Gyeongpo beach front 37.8045,128.9085 and
//   37.8065,128.9075, 0 citizens within 80 m at 20:00; the citizens walk chains built from OSM roads and the beach front walk is no road).
//   public/npc/regional-crowd.js promChains + PROM_* (estimated), npc.js promenade chains, scripts/bake-regional-promenades.mjs three more
//   beaches (Gyeongpo, Yeongildae, Ilsan). Checks:
//  0. data: every beach has a line of 300 m or more; the Gyeongpo line passes within 40 m of the first shot point;
//  1. promChains: pieces up to PROM_PIECE m, both lanes, the same pieces from either chunk (end to end, linked), cut where ok is false,
//     none for a chunk away from the lines;
//  2. the real citizen manager at the two Gyeongpo points (scene harness of tests/regional-night-crowd.mjs), Wednesday 14, 20, 23 h and
//     Friday 20 h: at 20 h at least 4 people within 80 m at each point and 12 at the two (before: 0), most on the promenade; fewer at
//     14 h and at most 3 at 23 h; under 2 ms a frame
//  3. walkers use the mapped Sokcho and Songjeong promenades on weekday and Friday evenings
// Run: node tests/regional-beach-walkers.mjs (checks 0 to 3); node tests/regional-beach-walkers.mjs lat lon
import { CITIZEN_MS, AMBIENT_MS, farCrowdSampler, settleFarCrowd } from './helpers/crowd-budget.mjs';
import { spawnSync } from 'node:child_process';
if (!process.argv[2]) {
  const assert = (await import('node:assert/strict')).default, fs = await import('node:fs');
  const M = await import('../public/npc/regional-crowd.js');
  const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
  const prom = JSON.parse(fs.readFileSync('public/props/promenades.json', 'utf8'));
  const pairs = a => { const o = []; for (let i = 0; i + 1 < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
  const len = P => P.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0);
  // 0. data
  for (const id of ['haeundae', 'gwangalli', 'gyeongpo', 'yeongildae', 'ilsan', 'sokcho', 'songjeong']) {
    const b = prom.beaches.find(q => q.id === id); assert.ok(b, `beach ${id}`);
    assert.ok(b.paths.reduce((s, p) => s + len(pairs(p)), 0) >= 300, `${id} line length`);
  }
  const gP = prom.beaches.find(q => q.id === 'gyeongpo').paths.flatMap(pairs), [gx, gz] = toXZ(37.8045, 128.9085);
  assert.ok(Math.min(...gP.map(([x, z]) => Math.hypot(x - gx, z - gz))) <= 40, 'the Gyeongpo line by the shot point');
  // 1. promChains on a bent synthetic line over two chunks
  const L = [{ P: [[0, 10], [500, 10], [900, 310]], water: 1 }], ok = () => true, y = () => 0;
  const A = M.promChains(L, 0, 0, 500, ok, y), B = M.promChains(L, 1, 0, 500, ok, y), all = [...A, ...B];
  assert.ok(A.length >= 4 && B.length >= 4 && all.every(c => c.l >= 11 && c.l <= M.PROM_PIECE + M.PROM_STEP + 1e-6 && c.p.length === 2 * c.u.length), 'piece sizes');
  assert.ok(A.every(c => Math.floor(c.x / 500) === 0) && B.every(c => Math.floor(c.x / 500) === 1), 'each chunk keeps the pieces whose middle is in it');
  const ends = c => [[c.p[0], c.p[1]], [c.p.at(-2), c.p.at(-1)]];
  // every piece end is the end of another piece, except the two line ends of each lane
  let open = 0; for (const c of all) for (const [ex, ez] of ends(c)) if (!all.some(d => d !== c && ends(d).some(([fx, fz]) => Math.hypot(fx - ex, fz - ez) < 1e-6))) open++;
  assert.equal(open, 2 * M.PROM_D.length, `open piece ends ${open}`);
  const lanes = new Set(A.map(c => Math.round(c.p[1] - 10))); assert.deepEqual([...lanes].sort((a, b) => a - b), M.PROM_D.map(d => Math.round(d)).sort((a, b) => a - b), 'two lanes, the land side and the sea side (+ toward the water)');
  const cut = M.promChains(L, 0, 0, 500, x => !(x > 200 && x < 230), y);
  assert.ok(cut.every(c => { for (let i = 0; i < c.p.length; i += 2) if (c.p[i] > 200 && c.p[i] < 230) return false; return true; }) && cut.length >= A.length, 'cut where not walkable');
  assert.equal(M.promChains(L, 5, 5, 500, ok, y).length, 0, 'none away from the lines');
  assert.ok(M.PROM_WD[20] > M.PROM_WD[14] && M.PROM_WE[20] > M.PROM_WE[14] && M.PROM_WD.length === 24 && M.PROM_WE.length === 24, 'evening above the afternoon');
  console.log('[PASS] 0. data, 1. promChains');
  function observe(name, la, lo) {
    const r = spawnSync(process.execPath, [import.meta.filename, String(la), String(lo)], { encoding: 'utf8', maxBuffer: 1 << 26 });
    const m = /^RES (.*)$/m.exec(r.stdout);
    assert.ok(m, `${name}: ${r.stderr.slice(-1500)}`);
    return JSON.parse(m[1]);
  }
  // 2. both Gyeongpo points
  const out = { gb0: observe('gb0', 37.8045, 128.9085), gb1: observe('gb1', 37.8065, 128.9075) };
  let sum = 0;
  for (const [name, R] of Object.entries(out)) {
    for (const k of ['3 20', '5 20']) { assert.ok(R[k].in80 >= 4, `${name} ${k}: ${R[k].in80} within 80 m`); assert.ok(R[k].prom * 2 >= R[k].people, `${name} ${k}: most on the promenade (${R[k].prom} of ${R[k].people})`); }
    sum += R['3 20'].in80;
    assert.ok(R['3 14'].people < R['3 20'].people, `${name}: fewer at 14 h`);
    assert.ok(R['3 23'].in80 <= 3, `${name}: quiet at 23 h`);
    for (const v of Object.values(R)) assert.ok(v.ms < CITIZEN_MS && !(v.amb >= AMBIENT_MS), `${name}: ${v.ms} ms a frame (far crowd ${v.amb} ms, own budget ${AMBIENT_MS})`);
  }
  assert.ok(sum >= 12, `${sum} within 80 m at the two points at 20 h`);
  console.log('[PASS] 2. people (placed, within 80 m, on the promenade): ' + JSON.stringify(out));
  for (const [id, lat, lon] of [['sokcho', 38.18882, 128.60498], ['songjeong', 35.17786, 129.19831]]) {
    const result = observe(id, lat, lon);
    // Nearby walkers on adjacent tiles can hide a missing central promenade.
    // The old check, 4 in each six second sample, passed or failed by which people happened to be strolling past.
    const evenings = [result['3 20'], result['5 20']], near = (evenings[0].mean80 + evenings[1].mean80) / 2;
    assert.ok(near >= 3, `${id}: ${near.toFixed(2)} within 80 m over two evenings`);
    if (id === 'sokcho') {
      for (const sample of evenings) {
        assert.ok(sample.onBeachTile > 0, 'walk on the mapped central tile even without vehicle roads');
      }
    }
    for (const { prom } of evenings) assert.ok(prom >= 4, `${id}: ${prom} on promenade chains`);
    console.log(`[PASS] 3. ${id}: ${near.toFixed(2)} within 80 m over two evenings, ${evenings.map(e => e.prom).join(' and ')} on promenade chains`);
  }
  console.log('=== REGIONAL BEACH WALKERS TESTS PASSED ===');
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

const res = {};
for (const [wd, h] of [[3, 14], [3, 20], [5, 20], [3, 23]]) {
  globalThis.__game.weekday = wd; globalThis.__game.hour = h; env.tod = h >= 19 || h < 6 ? 'night' : 'noon';
  await frames(30 * 12);
  tNpc = nNpc = 0; aNpc = ambT(); const ab = farCrowdSampler(ambT);
  // People walk in and out of the 80 m circle for minutes at a time, so count over a minute, not six seconds
  // On the Odongdo causeway, a walker can spend the first minute
  // going out along an 80 m path. Include the return at midday.
  const seconds = h === 14 && process.argv[4] === '--causeway' ? 120 : 60;
  let onBeachTile = 0, shore = 0, leisure = 0, idleHome = 0;
  let s = 0, s80 = 0, sp = 0, n = 0; for (let k = 0; k < seconds; k++) { await frames(30); if (k < 6) ab.mark(30); const L = npc.crowd.filter(a => !a.ab); s += L.length; s80 += L.filter(a => Math.hypot(a.x - st.pos.x, a.z - st.pos.z) < 80).length; sp += L.filter(a => a.ch?.pr).length;
    for (const a of L) {
      if (a.ch?.beach && a.ch.tx === TX && a.ch.tz === TZ) onBeachTile++;
      if (!a.ch?.seaSide || a.pts !== a.ch.p || a.npc?.walkTo) continue;
      shore++;
      if (a.activity === 'park_leisure') leisure++;
      if (a.activity === 'home_rest') idleHome++;
    }
    n++; }
  await settleFarCrowd(ab, () => frames(30), { get: () => [tNpc, nNpc, aNpc], set: (t, n, a) => { tNpc = t; nNpc = n; aNpc = a; } });
  const r = npc.countInView().regional;
  let tx = 0; for (let k = 0; k < 10; k++) { await frames(15); tx += T.agents.filter(q => q.active && !q.off && q.kind === 'taxi' && Math.hypot(q.motion[4] - st.pos.x, q.motion[6] - st.pos.z) < 300).length; }
  const f0 = +RC.at(st.pos.x, st.pos.z, h, 11, undefined).f.toFixed(4);
  res[wd + ' ' + h] = { shore, leisure, idleHome, onBeachTile: +(onBeachTile / n).toFixed(2), people: Math.round(s / n), in80: Math.round(s80 / n), mean80: +(s80 / n).toFixed(2), prom: Math.round(sp / n), taxi300: +(tx / 10).toFixed(1), ms: +((tNpc - ambT() + aNpc) / nNpc).toFixed(3), amb: ab.ms(), ambTries: ab.windows.length, ambAvg: +((ambT() - aNpc) / nNpc).toFixed(3), f: +r?.f?.toFixed(2), f0, cap: r?.cap, night: r?.night, down: r?.down };
}
console.log('RES ' + JSON.stringify(res));
process.exit(0);
