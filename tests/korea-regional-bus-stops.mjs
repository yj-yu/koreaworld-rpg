// Regional buses at real bus stops (Busan Seomyeon, real public/korea tiles and bs_ stops, offline): estimated routes cover the snapped
// stops, buses follow their route's order (e.nbs) and call at the stops, stand 8 to 14 s at the kerb next to the shelter, and open two
// kerb-side doorways (public/traffic-ext/regional.js busDwell, busDoors). Before: 3 s, no doors, buses wandering on any bus edge, routes
// dropped when a loop could not close on its first stop.
// Run: node tests/korea-regional-bus-stops.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { osmTile } from './helpers/osm-stops.mjs';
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
  if (s.startsWith('bus/')) return { ok: false, status: 404 }; // 실제 노선 자료가 없는 곳의 추정 노선을 본다 (실제 노선은 tests/bus-service.mjs)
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
// 일요일 감차(BUS_WE 0.8)에서는 일산 버스가 6대에 못 미친다. 실제 요일을 타지 않게 수요일로 고정한다.
globalThis.__game = { env: { tod: 'noon' }, weekday: 3 };
const st = { pos: new THREE.Vector3(0, 0, 0), mode: 'walk', yaw: 0, vy: 0, onGround: true };
// regional stops as public/props-ext/korea-stops.js hands them over (scene.userData.xs within 1.5 km, real public/korea/bs_*.json tiles)
const scene = new THREE.Scene(), xs = [];
for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) {
  const [gx, gz] = f.slice(3, -5).split('_').map(Number);
  if (Math.abs(gx * 16000 + 8000 - X) > 10000 || Math.abs(gz * 16000 + 8000 - Z) > 10000) continue;
  for (const s of osmTile('korea/' + f)) { const x = s[0] / 10, z = s[1] / 10; if (Math.hypot(x - X, z - Z) < 1500) xs.push({ name: s[4], x, z, tx: s[2] / 1000, tz: s[3] / 1000, ref: s[5], routes: s[6] }); }
}
assert.ok(xs.length > 30, `real Seomyeon bus stops (${xs.length})`);
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.update(1 / 30, st.pos, null, null);
const seoulBusCol = T.agents.filter(a => a.isBus).map(a => a.im.getColorAt(a.slot, new THREE.Color()).getHex()), seoulLines = T.agents.filter(a => a.isBus).map(a => a.l0?.no);


const frame = () => T.update(1 / 30, st.pos, null, null);
st.pos.set(X, 0, Z); T.onTeleport(st.pos); scene.userData.xs = xs; scene.userData.xsV = 1;
for (const k of order) loaded.set(k, full.get(k)); cc++;
for (let k = 0; k < 60; k++) frame();
const E = T.graph.edges.filter(e => e.kr && !e.dead), stopE = E.filter(e => e.stopS > 0), served = stopE.filter(e => e.b), rb = T.stats().regionalBus;
console.log(`[info] ${xs.length} stops within 1.5 km, ${stopE.length} snapped to an edge, ${served.length} on an estimated route; ${rb.routes} routes, planning ${rb.ms.toFixed(1)} ms`);
assert.ok(stopE.length >= 30 && served.length >= stopE.length * 0.9, 'estimated routes reach nearly every snapped stop');
assert.ok(rb.ms < 40, `route planning ${rb.ms} ms`);
console.log('[PASS] 1. routes cover the snapped stops');

const buses = () => T.agents.filter(a => a.isBus && a.active && a.edge?.kr), prev = new Map(), lastE = new Map(), ev = [], dw = [], busy = new Map();
// A new service starts short of its first stop and must call there before leaving that edge.
const first = new Map(buses().filter(a => a.edge.stopS > 0).map(a => [a, a.edge]));
assert.ok(first.size >= 2, 'sample includes buses starting on stop edges');
for (const [a, e] of first) assert.ok(a.motion[0] <= e.stopS, 'first stop already behind the bus');
let steps = 0, onRoute = 0, doorBad = 0, doorRight = 0, doorLeft = 0, doorMax = 0;
for (let k = 0; k < 120 * 30; k++) {
  frame();
  const D = scene.getObjectByName('regional-bus-doors'), A = D?.instanceMatrix.array;
  const opening = buses().filter(a => a.motion[2] > 0 && a._dw && Math.min(1, (a._dw - a.motion[2]) / 0.7, a.motion[2] / 0.7) > 0.02);
  if ((D?.count || 0) !== opening.length * 2) doorBad++;
  doorMax = Math.max(doorMax, D?.count || 0);
  for (let i = 0; i < (D?.count || 0); i++) {
    const x = A[i * 16 + 12], z = A[i * 16 + 14];
    let b = null, bd = 9; for (const a of opening) { const d = Math.hypot(a.motion[4] - x, a.motion[6] - z); if (d < bd) { bd = d; b = a; } }
    if (b) ((x - b.motion[4]) * -b.motion[8] + (z - b.motion[6]) * b.motion[7] > 0 ? doorRight++ : doorLeft++);
  }
  for (const a of buses()) {
    const m = a.motion, e = a.edge, le = lastE.get(a);
    if (first.has(a)) {
      assert.equal(e.id, first.get(a).id, 'left the first stop without boarding');
      if (m[2] > 0 && Math.abs(m[0] - e.stopS) < 3) first.delete(a);
    }
    // route order: an edge change goes to the route's next edge
    if (le && le !== e && le.nbs && !le.dead) { steps++; if (Object.values(le.nbs).includes(e)) onRoute++; }
    lastE.set(a, e);
    if (m[2] > 0 && !(prev.get(a) > 0) && e.stopS > 0 && Math.abs(m[0] - e.stopS) < 3) {
      let sh = 1e9; for (const s of xs) sh = Math.min(sh, Math.hypot(s.x - m[4], s.z - m[6]));
      ev.push({ sh, kerb: (a.edge.cr || a.edge.w / 2) }); busy.set(a, 0);
    }
    if (busy.has(a)) { if (m[2] > 0) busy.set(a, busy.get(a) + 1 / 30); else { dw.push(busy.get(a)); busy.delete(a); } }
    prev.set(a, m[2]);
  }
}
const med = A => [...A].sort((p, q) => p - q)[A.length >> 1];
console.log(`[info] 120 s, ${buses().length} buses: ${ev.length} stop calls, dwell median ${med(dw)?.toFixed(1)} s (min ${Math.min(...dw).toFixed(1)}, max ${Math.max(...dw).toFixed(1)}), bus centre to nearest shelter median ${med(ev.map(v => v.sh))?.toFixed(1)} m; edge changes on the route order ${onRoute} of ${steps}`);
assert.equal(first.size, 0, 'every first stop was served');
assert.ok(ev.length >= 12, `buses call at stops (${ev.length})`);
assert.ok(dw.length >= 6 && Math.min(...dw) >= 7.9 && Math.max(...dw) <= 14.1, 'regional dwell 8 to 14 s');
assert.ok(med(ev.map(v => v.sh)) < 8, 'buses stand next to the shelter');
assert.ok(steps > 50 && onRoute >= steps * 0.9, 'buses keep to their route order');
console.log('[PASS] 2. buses call at the stops in route order and dwell');
console.log(`[info] doors: up to ${doorMax} doorways, frames with a count other than 2 per bus at a stop ${doorBad}, doorways right of travel ${doorRight}, left ${doorLeft}`);
assert.ok(doorMax >= 4 && doorBad === 0, 'two doorways per bus standing at a stop');
assert.ok(doorRight > 100 && doorLeft <= doorRight * 0.01, 'doors on the kerb side');
console.log('[PASS] 3. kerb-side doors open at stops');

// back to Seoul: regional doors hidden
const SX = (126.9769 - O.lon) * O.kx, SZ = (O.lat - 37.5759) * O.kz;
st.pos.set(SX, 0, SZ); T.onTeleport(st.pos);
for (let k = 0; k < 30; k++) frame();
assert.equal(scene.getObjectByName('regional-bus-doors').count, 0, 'no regional doors in Seoul');
console.log('[PASS] 4. doors hidden back in Seoul');
// The same 250 m cell can contain a short distant street and a hairpin
// whose end points are far from the stop. Only the latter needs projection.
{
  const { planRegionalBuses } = await import('../public/traffic-ext/regional.js');
  const bend = { id: 0, u: 0, v: 1, L: 250, mx: 75, mz: 0, w: 10,
    pts: [50,0,50,100,100,100,100,0], cumLen: [0,100,150,250] };
  let reads = 0;
  const far = { id: 1, u: 2, v: 3, L: 40, mx: 220, mz: 99, w: 10,
    get pts() { reads++; return [200,99,240,99]; }, cumLen: [0,40] };
  const plan = planRegionalBuses({ nodes: [[],[],[],[]], edges: [bend,far],
    edgeBuckets: new Map([[0,[1,0]]]) }, 0, [{ name: 'bend', x: 44, z: 99 }]);
  assert.equal(plan.stops, 1);
  assert.equal(bend.stopS, 99);
  assert.equal(reads, 0, 'distant streets should be rejected before reading their vertices');
}
console.log('=== KOREA REGIONAL BUS STOPS TESTS PASSED ===');
