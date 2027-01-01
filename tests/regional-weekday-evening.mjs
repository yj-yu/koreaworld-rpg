// [BLDG-B] Weekday evenings and two more nightlife districts (public/traffic-ext/nightlife.js EVE_W, eveTime, NIGHT_SPOTS Samsan-dong
//   and Sangnam-dong; gpu-a shots-1214-c: Ulsan Samsan-dong 35.5400,129.3365 and Changwon Sangnam-dong 35.2230,128.6810 at 21:00 with
//   0 to 3 citizens and 0 to 2 taxis within 80 m). Estimated levels. The real citizen and traffic managers (harness of
//   tests/regional-night-crowd.mjs) at both places, a Wednesday at 14, 19, 21 and 23 h and a Friday at 21 h:
//  0. the evening window (eveTime) and the taxi share at the player (regional.js nightTaxi): EVE_W x NIGHT_TAXI on Wednesday 21:00,
//     NIGHT_TAXI on Friday, none on Wednesday 14:00 or 2 km away;
//  1. both places are nightlife spots: Wednesday 21:00 lifted EVE_W of the way to the Friday level (f); people within 80 m: at least 6
//     on the Wednesday evening and 10 on the Friday night (npc.js: more crowd candidates per chunk in the lift, so the nearest-first
//     fill takes them closer in; before: 4 to 8 at both);
//  2. Wednesday 23:00 and 14:00 as before (the evening lift is gone by 23:00; the late fares are taxi-demand.js); citizens under 2 ms
//     a frame. Taxis within 300 m are logged only (a few agents, noisy).
// Run: node tests/regional-weekday-evening.mjs (both places, as child processes); node tests/regional-weekday-evening.mjs lat lon
import { CITIZEN_MS, AMBIENT_MS, farCrowdSampler, settleFarCrowd } from './helpers/crowd-budget.mjs';
import { spawnSync } from 'node:child_process';
if (!process.argv[2]) {
  const assert = (await import('node:assert/strict')).default;
  const { NIGHT_PED, EVE_W, eveTime, nightTime } = await import('../public/traffic-ext/nightlife.js');
  const { pedDensity, DOWN_WD } = await import('../public/npc/regional-crowd.js');
  // 0. the window: Sunday to Thursday 19 to 23 h, full 20 to 22; never on Friday or Saturday (the night takes over)
  for (const [d, h, w] of [[3, 18.9, 0], [3, 19.5, 0.5], [3, 21, 1], [3, 22.5, 0.5], [3, 23, 0], [0, 21, 1], [4, 21, 1], [5, 21, 0], [6, 21, 0]]) assert.ok(Math.abs(eveTime(h, d) - w) < 1e-9, `eveTime day ${d} ${h} -> ${w} (${eveTime(h, d)})`);
  assert.ok(EVE_W > 0 && EVE_W < 1 && nightTime(21, 3) === 0, 'a lower level than the Friday night');
  const manifest = JSON.parse((await import('node:fs')).readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
  const { nightTaxi } = await import('../public/traffic-ext/regional.js');
  for (const [name, la, lo] of [['Samsan-dong', 35.5390, 129.3385], ['Sangnam-dong', 35.2230, 128.6810]]) {
    const x = (lo - O.lon) * O.kx, z = (O.lat - la) * O.kz, at = (wd, h, dx = 0) => { globalThis.__game = { weekday: wd }; return nightTaxi(x + dx, z, h, O); };
    const w21 = at(3, 21), f21 = at(5, 21), w14 = at(3, 14), far = at(3, 21, 2000);
    assert.ok(Math.abs(w21 - EVE_W) < 1e-9 && Math.abs(f21 - 1) < 1e-9 && w14 < 0.3 && far < EVE_W, `${name}: taxi share Wed 21 ${w21}, Fri 21 ${f21}, Wed 14 ${w14}, 2 km away ${far}`);
  }
  delete globalThis.__game;
  const out = {};
  for (const [name, la, lo] of [['Samsan-dong', 35.5380, 129.3395], ['Sangnam-dong', 35.2240, 128.6795]]) {
    const r = spawnSync(process.execPath, [import.meta.filename, String(la), String(lo)], { encoding: 'utf8', timeout: 900000 });
    const line = (r.stdout || '').split('\n').find(l => l.startsWith('RES '));
    assert.ok(line, `${name}: ran (${(r.stderr || '').slice(-400)})`);
    const R = JSON.parse(line.slice(4));
    out[name] = Object.fromEntries(Object.entries(R).map(([k, v]) => [k, `${v.people}/${v.in80} taxi ${v.taxi300} f ${v.f} cap ${v.cap}`]));
    // the street level without the lift at Wednesday 21:00 (downtown curve), and the lifted one
    const b = R['3 21'].f0, want = b + (NIGHT_PED - b) * EVE_W;
    assert.ok(R['3 21'].night === name && Math.abs(R['3 21'].f - want) < 0.02, `${name} Wed 21: evening lift (${R['3 21'].f} against ${want.toFixed(2)}, ${R['3 21'].night})`);
    assert.ok(R['5 21'].night === name && Math.abs(R['5 21'].f - NIGHT_PED) < 0.01, `${name} Fri 21: the night out (${R['5 21'].f})`);
    assert.ok(R['5 21'].cap >= R['3 21'].cap && R['3 21'].cap > R['3 23'].cap, `${name}: Friday >= Wednesday 21 > Wednesday 23 allowed in view (${R['5 21'].cap}, ${R['3 21'].cap}, ${R['3 23'].cap})`);
    assert.ok(R['3 21'].in80 >= 6 && R['5 21'].in80 >= 10 && R['5 21'].in80 >= R['3 21'].in80, `${name}: people within 80 m, Wed 21 ${R['3 21'].in80}, Fri 21 ${R['5 21'].in80}`);
    assert.ok(R['3 23'].night === null && Math.abs(R['3 23'].f - R['3 23'].f0) < 0.006, `${name} Wed 23: no lift (${R['3 23'].f})`);
    assert.ok(Math.abs(R['3 14'].f - R['3 14'].f0) < 0.006, `${name}: Wednesday 14:00 no lift (${R['3 14'].f})`);
    assert.ok(Object.values(R).every(v => v.ms < CITIZEN_MS && !(v.amb >= AMBIENT_MS)), `${name}: citizens under ${CITIZEN_MS} ms a frame, far crowd under ${AMBIENT_MS} (${Object.values(R).map(v => v.ms + '/' + v.amb)})`);
  }
  console.log('[PASS] 0. evening window, taxi share; 1, 2. people placed / within 80 m, taxis within 300 m: ' + JSON.stringify(out));
  console.log('=== REGIONAL WEEKDAY EVENING TESTS PASSED ===');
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

// Walking pauses are random. Replay the same pedestrian decisions in each isolated town process.
THREE.MathUtils.seededRandom(1);
Math.random = () => THREE.MathUtils.seededRandom();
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
for (const [wd, h] of process.env.WE_CASES ? JSON.parse(process.env.WE_CASES) : [[3, 14], [3, 19], [3, 21], [3, 23], [5, 21]]) {
  globalThis.__game.weekday = wd; globalThis.__game.hour = h; env.tod = h >= 19 || h < 6 ? 'night' : 'noon';
  await frames(30 * 12);
  tNpc = nNpc = 0; aNpc = ambT(); const ab = farCrowdSampler(ambT);
  let s = 0, s80 = 0, n = 0; for (let k = 0; k < 6; k++) { await frames(30); ab.mark(30); const L = npc.crowd.filter(a => !a.ab); s += L.length; s80 += L.filter(a => Math.hypot(a.x - st.pos.x, a.z - st.pos.z) < 80).length; n++; }
  await settleFarCrowd(ab, () => frames(30), { get: () => [tNpc, nNpc, aNpc], set: (t, n, a) => { tNpc = t; nNpc = n; aNpc = a; } });
  const r = npc.countInView().regional;
  let tx = 0; for (let k = 0; k < 10; k++) { await frames(15); tx += T.agents.filter(q => q.active && !q.off && q.kind === 'taxi' && Math.hypot(q.motion[4] - st.pos.x, q.motion[6] - st.pos.z) < 300).length; }
  const f0 = +RC.at(st.pos.x, st.pos.z, h, 11, undefined).f.toFixed(4);
  res[wd + ' ' + h] = { people: Math.round(s / n), in80: Math.round(s80 / n), taxi300: +(tx / 10).toFixed(1), ms: +((tNpc - ambT() + aNpc) / nNpc).toFixed(3), amb: ab.ms(), ambTries: ab.windows.length, ambAvg: +((ambT() - aNpc) / nNpc).toFixed(3), f: +r?.f?.toFixed(2), f0, cap: r?.cap, night: r?.night, down: r?.down };
}
console.log('RES ' + JSON.stringify(res));
process.exit(0);
