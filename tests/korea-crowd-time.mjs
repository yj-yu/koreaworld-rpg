// Regional walking crowd by hour, weekday and place (public/npc/regional-crowd.js createRegionalCrowd, pedDensity; npc.js applies it)
//   node tests/korea-crowd-time.mjs [lat lon]   (default Seomyeon; e.g. 35.2318 129.0868 for the Jangjeon-dong university quarter)
//  1. PED_SHARE_WE re-derived from public/data/news/pulse.json (people away from their 03:00 district on weekends, at least WE_LOCAL
//     of the weekday curve); weekend mornings
//     far quieter than weekday ones, weekend afternoons as busy or busier
//  2. places: downtowns (weekend afternoons busiest, shops shut early), university quarters (weekday classes and evenings, quiet
//     weekends), five-day markets (busiest late morning, more on weekend market days), terminals (Friday evening and Sunday afternoon
//     travel), plain streets; the night lift and the existing values untouched
//  3. the real citizen manager (worker-built chunks, real collider) at the scene: people placed at Wednesday and Saturday 08:00 and 14:00
//     (Saturday morning quieter; downtown Saturday afternoon busier, university quarter quieter), citizens under 2 ms a frame
import { CITIZEN_MS, AMBIENT_MS, farCrowdSampler, settleFarCrowd } from './helpers/crowd-budget.mjs';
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
let lowSpec = process.env.NPC_LOW_BOOT === '1';
const npc = createNpcManager(scene, camera, () => null, manifest, () => 0, () => 0, streamer, coll, st, env, { mode: 'clear' }, () => lowSpec, () => {}, farWalkers);
await npc.readyPromise;

// Check the same clock override traffic uses, before the simulation starts advancing.
{
  const game = globalThis.__game;
  globalThis.__game = { ...game, hour: 24, clockH: () => 9.5 };
  assert.equal(npc.countInView().hour, 0, 'hour override wraps to midnight and takes priority over the map clock');
  globalThis.__game.hour = -1;
  assert.equal(npc.countInView().hour, 9.5, 'disabling the override restores the map clock');
  globalThis.__game = game;
}

import * as RC from '../public/npc/regional-crowd.js';
import { MARKET_DATA } from '../public/journey/market-data.js';
const { pedDensity, PED_SHARE, PED_SHARE_WE, WE_PEAK, WE_LOCAL, createRegionalCrowd, UNI_SPOTS, MKT_CAP } = RC;
// 1) weekend curve
{
  const j = JSON.parse(fs.readFileSync(path.join(PUB, 'data/news/pulse.json'), 'utf8')), D = [];
  for (let h = 0; h < 24; h++) { let s = 0; for (const g of j.gus) s += Math.abs(g.we[h] - g.we[3]); D.push(s / 2); }
  const sm = D.map((v, i) => D[(i + 23) % 24] / 4 + v / 2 + D[(i + 1) % 24] / 4), m = Math.max(...sm);
  sm.forEach((v, h) => { const e = Math.max(0.04, v / m * WE_PEAK, PED_SHARE[h] * WE_LOCAL); assert.ok(Math.abs(e - PED_SHARE_WE[h]) < 0.006, `PED_SHARE_WE[${h}] ${PED_SHARE_WE[h]} vs pulse.json ${e.toFixed(3)}`); });
  const pk = PED_SHARE_WE.indexOf(Math.max(...PED_SHARE_WE));
  assert.ok(pk >= 13 && pk <= 15, `weekend peak in the early afternoon (${pk})`);
  assert.ok(pedDensity(8, true) < pedDensity(8) / 3 && pedDensity(14, true) >= pedDensity(14) && pedDensity(3, true) <= 0.05, 'weekend: quiet morning, busy afternoon, empty night');
  assert.deepEqual(PED_SHARE.map((_, h) => pedDensity(h + 0.5)), PED_SHARE, 'weekday curve unchanged');
  console.log(`[PASS] 1. weekend curve from pulse.json, peak ${pk}:00; 08:00 weekday ${pedDensity(8).toFixed(2)} / weekend ${pedDensity(8, true).toFixed(2)}, 14:00 ${pedDensity(14).toFixed(2)} / ${pedDensity(14, true).toFixed(2)}`);
}
// 2) places
{
  const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz], C = createRegionalCrowd(MARKET_DATA, toXZ);
  const at = (la, lo, h, wd, day = 11, dx = 0) => { const [x, z] = toXZ(la, lo); return C.at(x + dx, z, h, day, wd); };
  const rows = [];
  // downtown (Seomyeon)
  const D = (h, wd) => at(35.1565, 129.0590, h, wd);
  assert.equal(D(14, 3).down, 'Seomyeon');
  assert.ok(D(14, 6).f > D(14, 3).f && D(14, 3).f > pedDensity(14) * 1.2, `downtown: Saturday 14:00 ${D(14, 6).f.toFixed(2)} > Wednesday ${D(14, 3).f.toFixed(2)} > plain street ${pedDensity(14).toFixed(2)}`);
  assert.ok(D(8, 3).f < pedDensity(8) && D(8, 6).f < D(8, 3).f / 3, 'downtown mornings: shops shut, weekend mornings quiet');
  assert.ok(D(14, 6).cap(40) > D(14, 3).cap(40) - 1 && D(14, 6).cap(40) > 40, `more people in view on a downtown Saturday afternoon (${D(14, 6).cap(40)})`);
  rows.push(`downtown Wed/Sat 08 ${D(8, 3).f.toFixed(2)}/${D(8, 6).f.toFixed(2)}, 14 ${D(14, 3).f.toFixed(2)}/${D(14, 6).f.toFixed(2)}, 19 ${D(19, 3).f.toFixed(2)}/${D(19, 6).f.toFixed(2)}`);
  // university quarter (Jangjeon-dong)
  const [un, ula, ulo] = UNI_SPOTS[0], U = (h, wd) => at(ula, ulo, h, wd);
  assert.equal(U(11, 3).uni, un);
  assert.ok(U(11, 3).f >= pedDensity(11) * 1.5 && U(20, 3).f >= pedDensity(20) * 1.3, 'university quarter: classes and student evenings on weekdays');
  assert.ok(U(11, 6).f < U(11, 3).f / 2 && U(11, 6).f < pedDensity(11, true), 'university quarter quiet on weekends (below a plain weekend street)');
  rows.push(`${un} Wed/Sat 11 ${U(11, 3).f.toFixed(2)}/${U(11, 6).f.toFixed(2)}, 20 ${U(20, 3).f.toFixed(2)}/${U(20, 6).f.toFixed(2)}`);
  // five-day market (Miryang Arirang, days 2 and 7) 120 m away
  const mk = MARKET_DATA.markets.find(q => q[0] === '밀양 아리랑시장'), M = (h, wd, day = 17) => at(mk[2], mk[3], h, wd, day, 120);
  assert.equal(M(11, 3).market, mk[0]);
  assert.ok(M(11, 3).f / pedDensity(11) > M(9, 3).f / pedDensity(9) && M(11, 3).f / pedDensity(11) > M(15, 3).f / pedDensity(15), 'market busiest late morning (against the street)');
  assert.ok(M(11, 6).f / pedDensity(11, true) > M(11, 3).f / pedDensity(11) * 1.1, 'a weekend market day draws more');
  assert.equal(M(11, 3).cap(40) - M(11, 3, 18).cap(40), MKT_CAP, 'market extra people in view unchanged');
  rows.push(`market x street 09 ${(M(9, 3).f / pedDensity(9)).toFixed(2)}, 11 ${(M(11, 3).f / pedDensity(11)).toFixed(2)}, 15 ${(M(15, 3).f / pedDensity(15)).toFixed(2)}, weekend 11 ${(M(11, 6).f / pedDensity(11, true)).toFixed(2)}`);
  // terminal (Dongdaegu)
  const Tm = (h, wd) => at(35.8781, 128.6293, h, wd);
  assert.ok(Tm(18, 5).f > Tm(18, 3).f * 1.3 && Tm(15, 0).f / pedDensity(15, true) > Tm(15, 6).f / pedDensity(15, true) * 1.3, 'terminal: Friday evening and Sunday afternoon travel peaks');
  rows.push(`terminal 18 Wed/Fri ${Tm(18, 3).f.toFixed(2)}/${Tm(18, 5).f.toFixed(2)}, 15 Sat/Sun ${Tm(15, 6).f.toFixed(2)}/${Tm(15, 0).f.toFixed(2)}`);
  // plain street (2 km off Seomyeon), no weekday given = as before
  const P = (h, wd) => at(35.1565, 129.0590 + 0.03, h, wd);
  assert.ok(P(14, 3).down === null && P(14, 3).uni === null && Math.abs(P(14, 3).f - pedDensity(14)) < 1e-9 && Math.abs(P(14, 6).f - pedDensity(14, true)) < 1e-9, 'plain street: the curve itself');
  assert.ok(Math.abs(at(35.3, 128.5, 14, undefined).f - pedDensity(14)) < 1e-9, 'no weekday: weekday curve');
  console.log('[PASS] 2. places by hour and weekday: ' + rows.join('; '));
}
// 3) the citizen manager at the scene
let tNpc = 0, nNpc = 0;
// the far street crowd (ambient-crowd.js) is its own tier with its own budget: the citizen budget below is the near tier
let aNpc = 0; const ambT = () => npc.ambient?.spent?.() || 0;
const frames = async (n) => { for (let k = 0; k < n; k++) { const t0 = performance.now(); npc.update(1 / 30, st.pos, env.tod, 'clear'); tNpc += performance.now() - t0; nNpc++; T.update(1 / 30, st.pos, null, null); if (k % 30 === 29) await new Promise(r => setTimeout(r, 1)); } };
// NPC_LOW_BOOT=1 also exercises a cold start without cached sidewalks.
if (lowSpec) {
  globalThis.__game.weekday = 3; globalThis.__game.hour = 8;
  await frames(270);
  const cold = npc.countInView();
  assert.ok(!cold.hidden && cold.crowd > 0 && cold.crowd <= 7 && cold.active <= 5);
  assert.ok(npc.refreshCount < 30, 'incremental sidewalk work settles');
  const walker = npc.crowd.find(a => !a.ab && !a.st && !a.dgT);
  assert.ok(walker);
  const phase = walker.p;
  walker.wt = 2;
  await frames(5);
  assert.equal(walker.p, phase, 'idle animation preserves the planted foot');
  console.log('[PASS] cold low-spec sidewalks and paused gait');
  lowSpec = false;
}
const res = {};
for (const [wd, h] of [[3, 8], [3, 14], [6, 8], [6, 14], [3, 8]]) {
  globalThis.__game.weekday = wd; globalThis.__game.hour = h;
  await frames(30 * 12);
  tNpc = nNpc = 0; aNpc = ambT(); const ab = farCrowdSampler(ambT);
  let s = 0, n = 0; for (let k = 0; k < 6; k++) { await frames(30); ab.mark(30); s += npc.crowd.filter(a => !a.ab).length; n++; }
  await settleFarCrowd(ab, () => frames(30), { get: () => [tNpc, nNpc, aNpc], set: (t, n, a) => { tNpc = t; nNpc = n; aNpc = a; } });
  const r = npc.countInView().regional;
  res[`${wd === 6 ? 'Sat' : 'Wed'} ${h}`] = { people: Math.round(s / n), ms: +((tNpc - ambT() + aNpc) / nNpc).toFixed(3), amb: ab.ms(), ambTries: ab.windows.length, ambAvg: +((ambT() - aNpc) / nNpc).toFixed(3), f: +r?.f?.toFixed(2), cap: r?.cap, down: r?.down, uni: r?.uni };
}
console.log('[info] people placed: ' + JSON.stringify(res));
const N = k => res[k].people;
// A failed dynamic import disables the crowd. Require actual timing samples.
assert.ok(Object.values(res).every(r => r.ambAvg > 0), 'far crowd must run in every time window');
assert.ok(Object.values(res).every(r => r.ms < CITIZEN_MS && !(r.amb >= AMBIENT_MS)), `citizens under ${CITIZEN_MS} ms a frame at every hour, far crowd under ${AMBIENT_MS} (${Object.values(res).map(r => r.ms + "/" + r.amb)})`);
assert.ok(N('Sat 8') < N('Wed 8') * 0.6, `Saturday morning quieter than Wednesday morning (${N('Sat 8')} vs ${N('Wed 8')})`);
const down = res['Wed 14'].down, uni = res['Wed 14'].uni;
if (uni) assert.ok(N('Sat 14') < N('Wed 14'), `university quarter quieter on Saturday afternoon (${N('Sat 14')} vs ${N('Wed 14')})`);
else if (down) assert.ok(N('Sat 14') >= N('Wed 14') * 1.3, `downtown busier on Saturday afternoon (${N('Sat 14')} vs ${N('Wed 14')})`);
else assert.ok(N('Sat 14') >= N('Wed 14') * 0.9, `Saturday afternoon at least as busy (${N('Sat 14')} vs ${N('Wed 14')})`);
console.log(`[PASS] 3. ${down || uni || 'street'}: people placed Wed 08 ${N('Wed 8')}, Wed 14 ${N('Wed 14')}, Sat 08 ${N('Sat 8')}, Sat 14 ${N('Sat 14')}`);
lowSpec = true;
await frames(30);
const lite = npc.countInView(), n = npc.refreshCount;
assert.ok(lite.lowSpec && !lite.hidden && lite.crowd > 0 && lite.crowd <= 7 && lite.active <= 5);
const posed = () => npc.active.concat(npc.crowd).some(a => npc.visualPose(a));
assert.ok(posed(), 'the pose of a body is known for the people in view');
await frames(30);
assert.ok(npc.refreshCount - n < 3, 'quality changes do not rebuild the crowd each frame');
lowSpec = false;
await frames(30);
assert.ok(npc.countInView().crowd > 7 && posed());
console.log('[PASS] 4. low spec: ' + lite.active + ' named, ' + lite.crowd + ' walkers; normal density restored');
console.log('=== KOREA CROWD TIME TESTS PASSED ===');
process.exit(0);
