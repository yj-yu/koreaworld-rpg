// Regional pedestrian crossings at signal junctions (public/npc/npc.js walk graph longCross, crowd wait on the pedestrian light;
// src/traffic/index.js pedLight, pedGo). Real regional scene (worker-built chunks, real ChunkCollider), real traffic and citizen managers,
// no browser (harness of tests/korea-bus-shelters.mjs).
//   node tests/korea-regional-ped-crossings.mjs [lat lon]   (default Seomyeon, Busan; 35.8690 128.5960 for Daegu Dongseong-ro)
//  1. walk graph: crossing links over the wide roads at estimated signal junctions within 350 m; every link longer than 18.5 m runs
//     only over crosswalk pad and pavement (mostly pad), outside the Seoul manifest
//  2. Wednesday 18:00, 4 min: citizens cross at the signal junctions; a crossing under a light starts only while that light shows walk
//     for its direction, and on red people stand at the kerb (none moves 0.6 m toward the far side) and some wait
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
for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) === 2 || Math.abs(dz) === 2) { const tx = TX + dx, tz = TZ + dz; ways.set(tx + ',' + tz, decodeChunk((await kr.buildChunk(tx, tz)).raw).roads.map(q => { const pts = []; for (let i = 0; i < q.pts.length; i += 2) pts.push([q.pts[i], q.pts[i + 1]]); return { c: q.c, w: q.w, o: q.flags & 1 ? 1 : 0, pts }; })); }
for (const r of raws) ways.set(r.tx + ',' + r.tz, decodeChunk(r.buf).roads.map(q => { const pts = []; for (let i = 0; i < q.pts.length; i += 2) pts.push([q.pts[i], q.pts[i + 1]]); return { c: q.c, w: q.w, o: q.flags & 1 ? 1 : 0, pts }; }));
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
// a camera for the citizens' out-of-view checks (borrowed people appear only where it does not look)
const camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.3, 3000); camera.position.set(st.pos.x, 1.7, st.pos.z); camera.lookAt(st.pos.x, 1.7, st.pos.z - 10); camera.updateMatrixWorld();
const npc = createNpcManager(scene, camera, () => null, manifest, () => 0, () => 0, streamer, coll, st, env, { mode: 'clear' }, () => false, () => {});
await npc.readyPromise;

globalThis.__game.traffic = T;
globalThis.__game.hour = 18;
const { SIGNAL_FLAG } = await import('../src/traffic/index.js');
const step = () => { npc.update(1 / 30, st.pos, env.tod, 'clear'); T.update(1 / 30, st.pos, null, npc); };
const frames = async n => { for (let k = 0; k < n; k++) { step(); if (k % 30 === 29) await new Promise(r => setTimeout(r, 1)); } };
for (let i = 0; i < 10; i++) { await frames(30); await new Promise(r => setTimeout(r, 20)); }
// 1) walk graph at the signal junctions
const E = T.graph.edges.filter(e => e.kr && !e.dead), chs = npc.walkNets.flatMap(n => n.chs), Ls = [];
for (const e of E) { const L = T.pedLight(e.pts[0], e.pts[1]); if (L && !Ls.includes(L) && Math.hypot(L[0] - X, L[1] - Z) < 350) Ls.push(L); }
const endXZ = (c, e) => (e ? [c.p.at(-2), c.p.at(-1)] : [c.p[0], c.p[1]]);
const pad = (x, z) => coll.sidewalkAt(x, z, 2) > -1e8 && !(coll.sidewalkAt(x, z, 1) > -1e8), pave = (x, z) => coll.sidewalkAt(x, z, 1) > -1e8;
let lit = 0, longN = 0;
for (const L of Ls) {
  const R = (L[7] || 12) + 18; let cr = 0;
  for (const c of chs) for (const e of [0, 1]) { const [x, z] = endXZ(c, e); if (Math.hypot(x - L[0], z - L[1]) < R) for (const q of e ? c.n1 : c.n0) if (q[2]) cr++; }
  if (cr) lit++;
}
for (const c of chs) for (const e of [0, 1]) for (const q of e ? c.n1 : c.n0) {
  const [ax, az] = endXZ(c, e), [bx, bz] = endXZ(q[0], q[1]), d = Math.hypot(bx - ax, bz - az);
  if (d <= 18.5) continue;
  longN++;
  assert.ok(q[2] && d <= 36.01, `long link is a crossing within 36 m (${d.toFixed(1)})`);
  assert.ok(!manifest.chunks[`${c.tx},${c.tz}`], 'long crossings only outside Seoul');
  const n = Math.ceil(d / 1.5); let p = 0;
  for (let k = 1; k < n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; if (pad(x, z)) p++; else assert.ok(pave(x, z), `long crossing over pad or pavement only (${x.toFixed(1)}, ${z.toFixed(1)})`); }
  assert.ok(p >= 0.6 * (n - 1), `long crossing mostly on the pad (${p} of ${n - 1})`);
}
console.log(`[info] ${PLACE}: ${Ls.length} estimated signal junctions within 350 m, ${lit} with a crossing link; ${longN / 2} wide crossings (18.5 to 36 m)`);
assert.ok(Ls.length >= 8, `signal junctions found (${Ls.length})`);
assert.ok(longN >= 4 && lit >= Math.max(4, Ls.length * 0.25), `crossing links at the signal junctions (${lit} of ${Ls.length}, wide ${longN / 2})`);
assert.ok(Ls.every(L => L[6] & SIGNAL_FLAG.PED_LIGHT), 'regional signals carry a pedestrian light');
console.log('[PASS] 1. crossing links at the signal junctions');
// 2) 4 min of walking: wait on red, cross on green
const S = new Map(), X2 = [];
let redMove = 0, redStand = 0;
for (let k = 0; k < 30 * 240; k++) {
  step(); if (k % 30 === 29) await new Promise(r => setTimeout(r, 1));
  for (const a of npc.crowd || []) {
    let s = S.get(a); if (!s) S.set(a, s = { xg: 0 });
    const tx = a._tx, tz = a._tz, mx = (a.x + tx) / 2, mz = (a.z + tz) / 2;
    if (a.xg) {
      const L = T.pedLight(mx, mz);
      if (!s.xg) Object.assign(s, { xg: 1, k0: k, x: a.x, z: a.z, L });
      if (L && !T.pedGo(mx, mz, tx - a.x, tz - a.z) && !a.ab) { redStand++; const tl = Math.hypot(tx - s.x, tz - s.z) || 1; if (((a.x - s.x) * (tx - s.x) + (a.z - s.z) * (tz - s.z)) / tl > 0.6) redMove++; }
    } else if (s.xg) {
      s.xg = 0;
      const L = T.pedLight(mx, mz);
      X2.push({ L: !!L, go: !L || T.pedGo(mx, mz, tx - a.x, tz - a.z), w: (k - s.k0) / 30, len: Math.hypot(tx - a.x, tz - a.z) });
    }
  }
}
const lx = X2.filter(q => q.L), waited = lx.filter(q => q.w > 1);
console.log(`[info] 4 min at 18:00: ${X2.length} crossings, ${lx.length} under a light (${lx.filter(q => q.len > 18.5).length} wide), ${waited.length} waited for walk (${waited.map(q => q.w.toFixed(1)).join(', ')} s); red standing samples ${redStand}, stepped out ${redMove}`);
assert.ok(lx.length >= 3, `citizens cross at the signal junctions (${lx.length})`);
assert.ok(lx.every(q => q.go), 'a crossing under a light starts only on walk');
assert.ok(waited.length >= 1 && redStand > 0, `people wait for the walk light (${waited.length})`);
// (waiters may shuffle apart at the kerb; none steps over 0.6 m toward the far side on red)
assert.equal(redMove, 0, 'people stand at the kerb on red');
console.log('[PASS] 2. wait on red, cross on green');
console.log('=== KOREA REGIONAL PED CROSSINGS TESTS PASSED ===');
process.exit(0);
