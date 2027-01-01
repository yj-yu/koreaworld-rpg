// Intercity coaches at a real regional bus terminal (Daejeon Yuseong express terminal, real public/korea tiles and bs_ stops, offline).
// Before: coaches only spawned on expressway edges (c 0), which were islands in the regional graph (the Juso data has no interchange
// ramps; city roads feeding an expressway end at its edge), so no coach ever came to a terminal. Now noderizeWays joins those road ends to
// the expressway (graph only) and planRegionalCoaches gives each terminal a coach loop: expressway -> join -> terminal stop (20 to 30 s,
// one kerb-side door) -> join -> expressway. Coaches run 14 m/s at most on city roads.
// Run: node tests/korea-regional-coaches.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk, RFLAG_ONEWAY, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};

const LAT = 36.3585, LON = 127.3363, X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), full = new Map();
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
  // streamer roadSegs shape: { c, w, o, pts: [[x, z], ...] }
  full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, o: r.flags & RFLAG_ONEWAY ? 1 : 0, f: r.flags, bridge: !!(r.flags & RFLAG_BRIDGE), pts }; }));
}
const nRoads = [...full.values()].reduce((s, a) => s + a.filter(r => r.c <= 4).length, 0);
assert.ok(nRoads > 500, `real Yuseong near chunks carry city roads (${nRoads})`);
const order = [...full.keys()].sort((a, b) => { const d = k => { const [x, z] = k.split(',').map(Number); return (x - ctx) ** 2 + (z - ctz) ** 2; }; return d(a) - d(b); });

const loaded = new Map();
let cc = 1;
const streamer = {
  get committedCount() { return cc; },
  *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) yield* loaded.get(tx + ',' + tz) || []; },
  roadSegsAround: () => [],
};
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
const trafficMeta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
setTrafficMeta(trafficMeta);
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' } };
const st = { pos: new THREE.Vector3(0, 0, 0), mode: 'walk', yaw: 0, vy: 0, onGround: true };
// regional stops as public/props-ext/korea-stops.js hands them over (scene.userData.xs within 1.5 km, real public/korea/bs_*.json tiles)
const scene = new THREE.Scene(), xs = [];
for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) {
  const [gx, gz] = f.slice(3, -5).split('_').map(Number);
  if (Math.abs(gx * 16000 + 8000 - X) > 10000 || Math.abs(gz * 16000 + 8000 - Z) > 10000) continue;
  for (const s of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/korea', f), 'utf8'))) { const x = s[0] / 10, z = s[1] / 10; if (Math.hypot(x - X, z - Z) < 1500) xs.push({ name: s[4], x, z, tx: s[2] / 1000, tz: s[3] / 1000, ref: s[5], routes: s[6] }); }
}
assert.ok(xs.some(s => /터미널/.test(s.name)), 'the terminal stop is in the real stop list');
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.update(1 / 30, st.pos, null, null);
const seoulBusCol = T.agents.filter(a => a.isBus).map(a => a.im.getColorAt(a.slot, new THREE.Color()).getHex()), seoulLines = T.agents.filter(a => a.isBus).map(a => a.l0?.no);


const frame = () => T.update(1 / 30, st.pos, null, null);
st.pos.set(X, 0, Z); T.onTeleport(st.pos); scene.userData.xs = xs; scene.userData.xsV = 1;
for (const k of order) loaded.set(k, full.get(k)); cc++;
for (let k = 0; k < 60; k++) frame();
const E = T.graph.edges.filter(e => e.kr && !e.dead), nc = new Map();
for (const e of E) for (const n of [e.u, e.v]) { const o = nc.get(n) || nc.set(n, [0, 0]).get(n); o[e.c === 0 ? 0 : 1]++; }
const joins = [...nc.values()].filter(o => o[0] && o[1]).length, rc = T.stats().regionalCoach;
console.log(`[info] expressway edges ${E.filter(e => e.c === 0).length}, nodes joining expressway and city roads ${joins}; coach plan ${JSON.stringify(rc)}`);
assert.ok(joins >= 3, 'the expressway joins the city roads');
assert.ok(rc && rc.terminals >= 1 && rc.routes >= 1 && rc.viaX >= 1, 'a coach loop through the terminal and the expressway');
console.log('[PASS] 1. coach loop planned through the terminal and an expressway join');

const coaches = () => T.agents.filter(a => a.hw && a.active);
const run = sec => {
  const r = { calls: 0, dw: [], swaps: 0, steps: 0, onOrder: 0, vCity: 0, doorBad: 0, doors: 0 }, lastE = new Map(), pv = new Map();
  for (let k = 0; k < sec * 30; k++) {
    frame();
    for (const a of coaches()) {
      const m = a.motion, e = a.edge, le = lastE.get(a);
      if (le && le !== e) { if ((le.c === 0) !== (e.c === 0)) r.swaps++; if (le.hn && !le.dead) { r.steps++; if (le.hn === e) r.onOrder++; } }
      lastE.set(a, e);
      if (e.c > 0) r.vCity = Math.max(r.vCity, m[1]);
      if (m[2] > 0 && !(pv.get(a) > 0) && e.ts > 0) { r.calls++; r.dw.push(a._dw); }
      pv.set(a, m[2]);
    }
    const D = scene.getObjectByName('regional-bus-doors'), want = T.agents.filter(a => (a.isBus || a.hw) && a.active && a.edge?.kr && a.motion[2] > 0 && a._dw && Math.min(1, (a._dw - a.motion[2]) / 0.7, a.motion[2] / 0.7) > 0.02).reduce((s, a) => s + (a.hw ? 1 : 2), 0);
    if ((D?.count || 0) !== want) r.doorBad++;
    r.doors = Math.max(r.doors, want);
  }
  return r;
};
const r1 = run(300);
console.log(`[info] player at the terminal, 300 s: ${r1.calls} coach calls (dwell ${r1.dw.join(', ')} s), loop order ${r1.onOrder} of ${r1.steps} edge changes, top coach speed on city roads ${r1.vCity.toFixed(1)} m/s, door frames off ${r1.doorBad}`);
// where a coach comes back in along the loop is drawn at random: 2 to 4 calls, depending on the second the test starts (4 starts tried)
assert.ok(r1.calls >= 2 && r1.dw.every(d => d >= 20 && d <= 30), 'coaches call at the terminal and stand 20 to 30 s');
assert.ok(r1.steps >= 20 && r1.onOrder >= r1.steps * 0.8, 'coaches keep to the loop');
assert.ok(r1.vCity <= 14.01, 'coaches drive city speed off the expressway');
assert.equal(r1.doorBad, 0, 'door count matches the buses and coaches at stops');
console.log('[PASS] 2. coaches pull into the terminal and dwell');

// the player at the first expressway join on the loop: coaches come off and go onto the expressway there
let J = null;
for (const e of T.graph.edges) if (e.kr && !e.dead && e.hn && (e.c === 0) !== (e.hn.c === 0)) { J = e.pts.slice(-2); break; }
assert.ok(J, 'the loop has an expressway join');
st.pos.set(J[0], 0, J[1]); T.onTeleport(st.pos);
for (let k = 0; k < 60; k++) frame();
const r2 = run(240);
console.log(`[info] player at the join (${Math.hypot(J[0] - X, J[1] - Z).toFixed(0)} m from the terminal), 240 s: ${r2.swaps} coach moves between expressway and city roads`);
assert.ok(r2.swaps >= 3, 'coaches use the expressway joins');
console.log('[PASS] 3. coaches move between the expressway and the city roads');
console.log('=== KOREA REGIONAL COACHES TESTS PASSED ===');
