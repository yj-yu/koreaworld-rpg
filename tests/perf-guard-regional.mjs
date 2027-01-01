// Perf guard (no browser): the citizen manager (public/npc/npc.js) and the traffic manager (src/traffic/index.js) on a real regional
// scene, Seomyeon (Busan): 3x3 regional chunks built by the korea streamer and the chunk worker, a real ChunkCollider for the citizens'
// sidewalks. It counts the heavy rebuilds over N frames, so an every-frame rebuild regression fails here instead of in a profile
// (2026-12-12: the crowd key in update() lacked the weekday that refreshActive stored, and the crowd was rebuilt every frame).
//  1. standing 30 s (900 frames at 1/30 s, Friday 08:12): crowd rebuilds (npc.refreshCount) at most 3, regional graph rebuilds and
//     regional bus plans at most 1 each, car (re)spawns at most 6 per second; people and cars present;
//  2. walking 30 s at 1.4 m/s (42 m, under the 55 m refresh step): crowd rebuilds at most 3;
//  3. the rebuilds still happen when they should: crossing a half hour (08:29 -> 08:31) gives one, a 120 m move gives one, and the
//     weekday change (Friday -> Saturday) gives one;
//  4. timing printed only (machine dependent, not asserted).
// Run: node tests/perf-guard-regional.mjs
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
const LAT = 35.1565, LON = 129.0590, X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz, TX = Math.floor(X / CHUNK_SIZE), TZ = Math.floor(Z / CHUNK_SIZE);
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
for (const r of raws) ways.set(r.tx + ',' + r.tz, decodeChunk(r.buf).roads.map(q => { const pts = []; for (let i = 0; i < q.pts.length; i += 2) pts.push([q.pts[i], q.pts[i + 1]]); return { c: q.c, w: q.w, f: q.flags, o: q.flags >> 1 & 1, bridge: !!(q.flags & 1), pts }; }));
let cc = 2;
const streamer = {
  korea: kr, get committedCount() { return cc; },
  *roadWaysAround(x, z, r) { for (let tz = Math.floor((z - r) / CHUNK_SIZE); tz <= Math.floor((z + r) / CHUNK_SIZE); tz++) for (let tx = Math.floor((x - r) / CHUNK_SIZE); tx <= Math.floor((x + r) / CHUNK_SIZE); tx++) yield* ways.get(tx + ',' + tz) || []; },
  roadSegsAround: () => [],
};

// All extra cars from the start. Left alone they come on a tenth a second as far as this machine keeps up, and those without a free
// road try again: 153 to 571 tries in the same 30 s on 2026-12-28, depending on the machine.
globalThis.__koopTrafficX = 1;
globalThis.__game = { hour: 8.2, weekday: 5, env: { tod: 'day' } };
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
for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(globalThis, k, { value: { getItem: () => null, setItem() {} }, configurable: true });
const { DataTexture, RGBAFormat, FloatType, NearestFilter, MeshDepthMaterial } = THREE;
globalThis.__koopLib = { THREE, SEOUL_DONGS: Dist.SEOUL_DONGS, assetUrl, segProj, mkEl, ldJ, svJ, n3, getSh, loadGlbGeometries, wanted, lifeText, FleetSpecs, T3: { DataTexture, RGBAFormat, FloatType, NearestFilter, MeshDepthMaterial } };
const { createNpcManager } = await import('../public/npc/npc.js');
const { farWalkers } = await import('./helpers/far-walkers.mjs');
const npc = createNpcManager(scene, null, () => null, manifest, () => 0, () => 0, streamer, coll, st, env, { mode: 'clear' }, () => false, () => {}, farWalkers);
await npc.readyPromise;

const tNpc = [], tTr = [];
const frames = async (n, walk = 0) => {
  for (let k = 0; k < n; k++) {
    st.pos.x += walk / 30;
    let t = performance.now(); npc.update(1 / 30, st.pos, env.tod, 'clear'); tNpc.push(performance.now() - t);
    t = performance.now(); T.update(1 / 30, st.pos, null, null); tTr.push(performance.now() - t);
    if (k % 30 === 29) await new Promise(r => setTimeout(r, 1));
  }
};
const snap = () => ({ r: npc.refreshCount, ...T.stats().perf });
const diff = (a, b) => Object.fromEntries(Object.keys(a).map(k => [k, b[k] - a[k]]));
// warm: data loads (regional crowd, density, capacity tiles) each reset the key once. Cars that find no free road wait 1, 2, 4, 8, then 16 s
for (let i = 0; i < 60; i++) { await frames(30); await new Promise(r => setTimeout(r, 20)); }

// 1) standing
{
  tNpc.length = tTr.length = 0;
  const a = snap(); await frames(900); const d = diff(a, snap());
  const people = npc.active.length + npc.crowd.length, cars = T.agents.filter(q => q.active).length;
  console.log(`[info] standing 30 s: ${JSON.stringify(d)}; people ${people}, cars ${cars}`);
  assert.ok(typeof npc.refreshCount === 'number' && npc.refreshCount > 0, 'crowd built');
  assert.ok(d.r <= 3, `crowd rebuilt ${d.r} times in 900 frames (every-frame rebuild?)`);
  assert.ok(d.graph <= 1 && d.buses <= 1, `regional graph ${d.graph}, bus plans ${d.buses} in 900 frames`);
  assert.ok(d.spawns <= 6 * 30, `car (re)spawns ${d.spawns} in 30 s`);
  assert.ok(people >= 5 && cars >= 20, `people ${people}, cars ${cars}`);
  console.log(`[PASS] 1. standing 30 s: ${d.r} crowd rebuilds, ${d.graph} graph rebuilds, ${d.buses} bus plans, ${d.spawns} car spawns; ${people} people, ${cars} cars`);
}
// 2) walking under the refresh step
{
  const a = snap(); await frames(900, 1.4); const d = diff(a, snap());
  console.log(`[info] walking 42 m: ${JSON.stringify(d)}`);
  assert.ok(d.r <= 3, `crowd rebuilt ${d.r} times walking 42 m`);
  assert.ok(d.graph <= 1 && d.buses <= 1, 'graph and bus plans while walking');
  console.log(`[PASS] 2. walking 42 m: ${d.r} crowd rebuilds, ${d.graph} graph rebuilds`);
}
// 3) the rebuilds that should happen
{
  globalThis.__game.hour = 8.48; await frames(30);
  let a = npc.refreshCount; globalThis.__game.hour = 8.52; await frames(60);
  const hh = npc.refreshCount - a;
  a = npc.refreshCount; st.pos.x += 120; await frames(60);
  const mv = npc.refreshCount - a;
  a = npc.refreshCount; globalThis.__game.weekday = 6; await frames(60);
  const wd = npc.refreshCount - a;
  console.log(`[info] half hour ${hh}, 120 m move ${mv}, weekday ${wd}`);
  assert.ok(hh >= 1 && hh <= 2, 'half hour crossing rebuilds once'); assert.ok(mv >= 1 && mv <= 2, '120 m move rebuilds once'); assert.ok(wd >= 1 && wd <= 2, 'weekday change rebuilds once');
  console.log('[PASS] 3. rebuilds on a half hour crossing, a 120 m move and a weekday change, once each');
}
// 4) timing (info)
{
  const q = (A, p) => [...A].sort((x, y) => x - y)[Math.floor(A.length * p)] || 0, avg = A => A.reduce((x, y) => x + y, 0) / (A.length || 1);
  console.log(`[info] per frame: citizens avg ${avg(tNpc).toFixed(3)} ms (p99 ${q(tNpc, 0.99).toFixed(2)}), traffic avg ${avg(tTr).toFixed(3)} ms (p99 ${q(tTr, 0.99).toFixed(2)})`);
}
npc.dispose?.(); T.dispose?.();
console.log('=== PERF GUARD REGIONAL TESTS PASSED ===');
process.exit(0);
