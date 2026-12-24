// Regional city traffic on real data: Busan Seomyeon near chunks built from the real public/korea tiles (Juso roads, offline, no OSM minor
// ways), fed to the traffic manager the way the browser streamer does (roads arrive some time after the teleport, a few chunks per frame).
// Guards the bug where city streets stayed empty for many seconds after arrival: the regional graph is built only after the teleport spawn
// ran on an empty graph, and the respawn path never places a car within 220 m in front of the camera.
// Run: node tests/korea-regional-traffic.mjs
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
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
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
// Timetables reduce Sunday service. Sample a weekday noon consistently.
globalThis.__game = { hour: 12, weekday: 3, env: { tod: 'noon' } };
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

// 1) teleport from Seoul to Seomyeon before any near chunk exists, roads arrive after 1 s, one chunk per frame (nearest first)
st.pos.set(X, 0, Z);
T.onTeleport(st.pos);
scene.userData.xs = xs; scene.userData.xsV = 1;
for (let k = 0; k < 30; k++) frame();
assert.equal(T.graph.edges.filter(e => e.kr && !e.dead).length, 0, 'no regional graph before roads arrive');
let worst = 0, builds = 0, lastN = 0;
for (let k = 0; k < 30; k++) {
  if (order.length) { const key = order.shift(); loaded.set(key, full.get(key)); cc++; }
  const ms = frame(), n = T.graph.edges.filter(e => e.kr && !e.dead).length;
  if (n !== lastN) { builds++; worst = Math.max(worst, ms); lastN = n; }
}
const s1 = T.stats(), v1 = inView();
console.log(`[info] Seomyeon 1 s after roads arrive: regional edges ${lastN}, rebuilds ${builds}, worst rebuild frame ${worst.toFixed(1)} ms, active cars ${s1.activeCars}, in view ${v1}`);
assert.ok(lastN > 2000, `regional graph from real roads (${lastN} edges)`);
assert.ok(s1.activeCars >= 40, `cars spawned on the regional graph (${s1.activeCars})`);
assert.ok(v1 >= 6, `cars in view within 1 s of the roads arriving (${v1}; was 0 to 3 before the arrival fill)`);
console.log('[PASS] 1. late-arriving real city roads fill the street in view (teleport spawn on an empty graph no longer leaves it empty)');

// 1b) the regional graph is one connected street network (ways cross without shared vertices in the data; noderizeWays joins them)
{
  const E = T.graph.edges.filter(e => e.kr && !e.dead), out = new Map();
  for (const e of E) (out.get(e.u) || out.set(e.u, []).get(e.u)).push(e.v);
  const N = new Set(E.flatMap(e => [e.u, e.v]));
  // largest strongly connected component (iterative Tarjan)
  let idx = 0, big = 0; const I = new Map(), Lw = new Map(), on = new Set(), stk = [];
  for (const s0 of N) {
    if (I.has(s0)) continue;
    const cs = [[s0, 0]]; I.set(s0, idx); Lw.set(s0, idx++); stk.push(s0); on.add(s0);
    while (cs.length) {
      const fr = cs.at(-1), [v, i] = fr, nb = out.get(v) || [];
      if (i < nb.length) { fr[1]++; const w = nb[i]; if (!I.has(w)) { I.set(w, idx); Lw.set(w, idx++); stk.push(w); on.add(w); cs.push([w, 0]); } else if (on.has(w)) Lw.set(v, Math.min(Lw.get(v), I.get(w))); }
      else { cs.pop(); if (cs.length) { const p = cs.at(-1)[0]; Lw.set(p, Math.min(Lw.get(p), Lw.get(v))); } if (Lw.get(v) === I.get(v)) { let n = 0, w; do { w = stk.pop(); on.delete(w); n++; } while (w !== v); big = Math.max(big, n); } }
    }
  }
  console.log(`[info] regional graph: ${E.length} edges, ${N.size} nodes, largest strongly connected part ${big} (${(big / N.size * 100).toFixed(0)} %)`);
  assert.ok(big > N.size * 0.8, `largest strongly connected part ${big} of ${N.size} nodes (was 63 of 2,646 before noderizeWays)`);
  console.log('[PASS] 1b. regional streets form one connected network');
}

// 1c) estimated regional buses on routes through the real stops, generic city livery
{
  const rb = T.stats().regionalBus, buses = T.agents.filter(a => a.isBus && a.active);
  console.log(`[info] regional buses: ${JSON.stringify(rb)}, active ${buses.length}, lines ${[...new Set(buses.map(a => a.lineNo))].join(' ')}`);
  assert.ok(rb && rb.routes >= 2 && rb.stops >= 20 && rb.edges > 50, 'estimated routes planned through snapped stops');
  assert.ok(buses.length >= 6, `regional buses run (${buses.length})`);
  assert.ok(buses.every(a => a.edge.kr && a.edge.b), 'buses stay on estimated route edges');
  assert.ok(buses.every(a => a.lineNo.startsWith('추정') && a.lineName.includes('~')), 'line labels are estimated routes (no real Seoul number)');
  const stops = T.graph.edges.filter(e => e.kr && !e.dead && e.stopS > 0);
  assert.ok(stops.length >= 20 && stops.every(e => e.sn && e.stopS >= 18 && e.stopS <= e.L), 'stops on regional edges');
  const col = T.agents.filter(a => a.isBus).map(a => a.im.getColorAt(a.slot, new THREE.Color()).getHex());
  assert.ok(col.some((c, i) => c !== seoulBusCol[i]), 'city livery replaces the Seoul colours');
  assert.ok(rb.ms < 30, `route planning ${rb.ms} ms`);
  console.log('[PASS] 1c. regional buses on estimated routes, city livery');
}

// 2) the street stays populated (cars keep driving, no mass despawn)
for (let k = 0; k < 120; k++) frame();
const s2 = T.stats(), v2 = inView();
assert.ok(s2.activeCars >= 40 && v2 >= 4, `after 4 more seconds: active ${s2.activeCars}, in view ${v2}`);
assert.ok(s2.activeBuses >= 6, `regional buses keep running (${s2.activeBuses})`);
console.log(`[PASS] 2. 4 s later: active ${s2.activeCars}, in view ${v2}`);

// 3) back to Seoul (Gwanghwamun): the regional graph is dropped and the Seoul traffic returns as before
const SX = (126.9769 - O.lon) * O.kx, SZ = (O.lat - 37.5759) * O.kz;
st.pos.set(SX, 0, SZ);
T.onTeleport(st.pos);
for (let k = 0; k < 30; k++) frame();
const s3 = T.stats();
assert.equal(T.graph.edges.filter(e => e.kr && !e.dead).length, 0, 'regional graph dropped in Seoul');
assert.ok(s3.activeBuses > 0 && s3.activeCars >= 40, `Seoul traffic back (cars ${s3.activeCars}, buses ${s3.activeBuses})`);
const bk = T.agents.filter(a => a.isBus);
assert.deepEqual(bk.map(a => a.im.getColorAt(a.slot, new THREE.Color()).getHex()), seoulBusCol, 'Seoul bus colours restored');
assert.ok(bk.filter(a => a.active).every(a => a.lineNo === '' && a.lineName === '시내버스 (노선 추정)'), 'regional labels cleared; street-traffic numbers a Seoul bus once it matches a stop');
assert.deepEqual(bk.map(a => a.l0?.no), seoulLines, 'Seoul routes kept');
assert.equal(T.stats().regionalBus.routes, 0, 'no regional routes in Seoul');
console.log(`[PASS] 3. back in Seoul: cars ${s3.activeCars}, buses ${s3.activeBuses}, Seoul colours and line numbers`);
// 4) Ilsan (Goyang): stops there carry route numbers, so routes are numbered (real number, estimated path)
{
  const la = 37.6682, lo = 126.7654, x0 = (lo - O.lon) * O.kx, z0 = (O.lat - la) * O.kz, cx = Math.floor(x0 / CHUNK_SIZE), cz = Math.floor(z0 / CHUNK_SIZE);
  loaded.clear();
  for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
    const d = decodeChunk((await kr.buildChunk(cx + dx, cz + dz)).raw);
    loaded.set((cx + dx) + ',' + (cz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
  }
  const ys = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) {
    const [gx, gz] = f.slice(3, -5).split('_').map(Number);
    if (Math.abs(gx * 16000 + 8000 - x0) > 10000 || Math.abs(gz * 16000 + 8000 - z0) > 10000) continue;
    for (const s of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/korea', f), 'utf8'))) { const x = s[0] / 10, z = s[1] / 10; if (Math.hypot(x - x0, z - z0) < 1500) ys.push({ name: s[4], x, z, tx: s[2] / 1000, tz: s[3] / 1000, ref: s[5], routes: s[6] }); }
  }
  st.pos.set(x0, 0, z0); T.onTeleport(st.pos); scene.userData.xs = ys; scene.userData.xsV = 2; cc++;
  for (let k = 0; k < 60; k++) frame();
  const rb = T.stats().regionalBus, buses = T.agents.filter(a => a.isBus && a.active);
  console.log(`[info] Ilsan: ${ys.filter(s => s.routes).length} of ${ys.length} stops numbered, ${JSON.stringify(rb)}, lines ${[...new Set(buses.map(a => a.lineNo))].slice(0, 6).join(' ')}`);
  assert.ok(rb.numbered >= 5, `numbered estimated routes (${rb.numbered})`);
  assert.ok(buses.length >= 6 && buses.some(a => !a.lineNo.startsWith('추정')) && buses.every(a => a.lineName.endsWith('(추정)')), 'buses carry route numbers, every line marked estimated');
  console.log('[PASS] 4. Ilsan: routes from shared route numbers');
}
console.log('=== KOREA REGIONAL TRAFFIC TESTS PASSED ===');
