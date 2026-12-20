// Regional street graph rebuild on real Seomyeon chunks (reviewer 1211 items 1 and 2):
// 1. after a rebuild, cars must not drive onto retired edges: a cached next edge (ag.nx) kept leading cars into the old graph, whose signal
//    bindings were already cleared, so they ran junctions.
// 2. the rebuild gate must notice near chunk turnover: one column unloading and another loading in place, with an equal or smaller road
//    count, used to skip the rebuild (count-only gate), leaving new streets without a graph.
// Run: node tests/korea-regional-rebuild.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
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

// Seomyeon, Busan (the browser shot that had 0 cars 5 s after arrival)
const LAT = 35.1578, LON = 129.0597, X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), full = new Map();
for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) {
  const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
  // streamer roadSegs shape: { c, w, o, pts: [[x, z], ...] }
  full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
}
const nRoads = [...full.values()].reduce((s, a) => s + a.filter(r => r.c <= 4).length, 0);
assert.ok(nRoads > 1000, `real Seomyeon near chunks carry city roads (${nRoads})`);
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
assert.ok(xs.length > 30, `real Seomyeon bus stops (${xs.length})`);
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.update(1 / 30, st.pos, null, null);
const seoulBusCol = T.agents.filter(a => a.isBus).map(a => a.im.getColorAt(a.slot, new THREE.Color()).getHex()), seoulLines = T.agents.filter(a => a.isBus).map(a => a.l0?.no);

// cars a player at (X, Z) sees: active, within 220 m, inside the camera's forward cone (the rule the respawn path keeps clear)
const inView = () => {
  const ca = (st.camYaw ?? st.yaw - Math.PI) + Math.PI;
  return T.agents.filter(a => { if (!a.active) return false; const dx = a.motion[4] - X, dz = a.motion[6] - Z, d = Math.hypot(dx, dz); return d < 220 && dx * Math.sin(ca) + dz * Math.cos(ca) > 0.35 * d; }).length;
};
const frame = () => { const t0 = performance.now(); T.update(1 / 30, st.pos, null, null); return performance.now() - t0; };


// all 9 x 9 chunks lie within the 1,200 m way radius. Column counts of city roads (c <= 4), to pick a turnover that keeps the count equal
// or smaller (the case the old count-only gate skipped)
const colRoads = dx => { let n = 0; for (let dz = -4; dz <= 4; dz++) n += full.get((ctx + dx) + ',' + (ctz + dz)).filter(r => r.c <= 4 && r.pts.length > 1).length; return n; };
// the outermost columns that still overlap the 1,200 m way radius
const inR = dx => (ctx + dx + 1) * CHUNK_SIZE > X - 1200 && (ctx + dx) * CHUNK_SIZE < X + 1200;
const xL = [-4, -3, -2].find(inR), xR = [4, 3, 2].find(inR), cols = [[xL, colRoads(xL)], [xR, colRoads(xR)]].sort((a, b) => a[1] - b[1]);
const [inCol, outCol] = [cols[0], cols[1]];
console.log(`[info] turnover: column ${outCol[0]} (${outCol[1]} roads) unloads, column ${inCol[0]} (${inCol[1]} roads) loads`);
assert.ok(inCol[1] > 20, 'the loading column brings new streets');
const setCols = skip => { loaded.clear(); for (const [k, v] of full) if (+k.split(',')[0] - ctx !== skip) loaded.set(k, v); cc++; };

st.pos.set(X, 0, Z); T.onTeleport(st.pos); scene.userData.xs = xs; scene.userData.xsV = 1;
setCols(inCol[0]);
// settle past the 6 s arrival fill (which respawns every car on a rebuild) so the turnover rebuild meets cars mid-street
for (let k = 0; k < 240; k++) frame();
const krLive = () => T.graph.edges.filter(e => e.kr && !e.dead);
const colOf = e => Math.floor((e.mx) / CHUNK_SIZE) - ctx;
const before = krLive();
assert.ok(before.length > 2000 && !before.some(e => colOf(e) === inCol[0] && e.pts.every((v, i) => i & 1 || Math.floor(v / CHUNK_SIZE) - ctx === inCol[0])), 'before: graph built without the unloaded column');
const onKr = T.agents.filter(a => a.active && a.edge?.kr).length;
assert.ok(onKr > 30, `cars on regional streets before turnover (${onKr})`);
console.log(`[PASS] 0. Seomyeon settled: ${before.length} regional edges, ${onKr} cars on them`);

// 2) turnover in place (no movement): the gate must notice the road set changed
const nW = () => [...streamer.roadWaysAround(X, Z, 1200)].filter(s => s.c <= 4 && !s.ys && s.pts.length > 1).length, n0 = nW();
const oldE = new Set(before);
const signalApproaches = before.filter(e => e.jc);
assert.ok(signalApproaches.length, 'Seomyeon contains junction queues before the rebuild');
setCols(outCol[0]);
const n1 = nW();
console.log(`[info] ways in the 1,200 m radius: ${n0} before, ${n1} after (old gate rebuilt only above ${Math.round(n0 * 1.15 + 4)})`);
assert.ok(n1 <= n0, 'turnover keeps the way count equal or smaller');
// the refresh check runs every 0.25 s: step up to 0.5 s and stop on the rebuild frame
let ms = 0;
for (let k = 0; k < 15 && T.graph.edges.find(e => e.kr && !e.dead && oldE.has(e)); k++) ms = frame();
const after = krLive();
const fresh = after.filter(e => colOf(e) === inCol[0]).length, stale = after.filter(e => e.pts.every((v, i) => i & 1 || Math.floor(v / CHUNK_SIZE) - ctx === outCol[0])).length;
console.log(`[info] after turnover: ${after.length} regional edges, ${fresh} in the new column, ${stale} wholly in the unloaded column, rebuild frame ${ms.toFixed(1)} ms`);
assert.ok(!after.some(e => oldE.has(e)), 'regional graph rebuilt on road turnover with an equal or smaller road count');
assert.ok(fresh > 20 && stale === 0, 'new streets are in the graph, unloaded streets are gone');
assert.ok(signalApproaches.every(e => e.dead && e.el === -1 && !e.jc), 'a car still leaving a retired approach cannot queue against a removed signal');
console.log('[PASS] 2. turnover within 900 m with no count growth rebuilds the graph');

// 1) cars on retired edges after the rebuild: moved onto the new edge under them (or marked for respawn), cached next edge dropped
const act = T.agents.filter(a => a.active && a.edge);
const onDead = act.filter(a => a.edge.dead && !a.respawn), nxDead = act.filter(a => a.nx?.dead);
console.log(`[info] rebuild frame: ${act.filter(a => a.edge.kr && !a.edge.dead).length} cars on new regional edges, ${act.filter(a => a.edge.dead).length} on retired edges (${act.filter(a => a.edge.dead && a.respawn).length} marked respawn), ${nxDead.length} with a retired next edge`);
assert.equal(onDead.length, 0, 'no car keeps driving a retired edge unless marked for respawn');
assert.equal(nxDead.length, 0, 'no cached next edge points at a retired edge');
// signals: cars on the new graph see its lights (el points into the live light table or -1)
assert.ok(act.every(a => a.edge.dead || a.edge.el < T.graph.lights.length), 'edge signal bindings are from the live light table');
let entered = 0, nxSeen = 0;
const prev = new Map(T.agents.map(a => [a, a.edge]));
for (let k = 0; k < 240; k++) {
  frame();
  for (const a of T.agents) {
    if (!a.active || !a.edge) continue;
    if (a.edge !== prev.get(a) && a.edge.dead) entered++;
    if (a.nx?.dead && a.nf === a.edge && !a.edge.dead) nxSeen++;
    prev.set(a, a.edge);
  }
}
console.log(`[info] 8 s after: entered retired edges ${entered}, live cars holding a retired next edge ${nxSeen}, still on retired edges ${T.agents.filter(a => a.active && a.edge?.dead).length}`);
assert.equal(entered, 0, 'no car enters a retired edge after the rebuild');
assert.equal(nxSeen, 0, 'no car on a live edge plans a retired next edge');
assert.ok(T.agents.filter(a => a.active && a.edge?.kr && !a.edge.dead).length > 30, 'street still populated');
console.log('[PASS] 1. no car drives onto retired edges after a rebuild');
console.log('=== KOREA REGIONAL REBUILD TESTS PASSED ===');
