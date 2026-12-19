// Rush hour congestion at the big regional junctions (public/traffic-ext/regional.js JAMS, jamZone, jamLevel, jamSpeed; hooks in
// src/traffic/index.js): regional edges near Seomyeon, Banwoldang and Dunsan carry a zone weight, and at the 08 and 18 peaks cars there
// are held to the jam speed, so they crawl and queue at the signals; at midday a little, at night not at all.
// Measured at Seomyeon, Busan (real public/korea tiles, offline; harness of tests/korea-rush-hours.mjs).
// Run: node tests/korea-rush-congestion.mjs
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
  full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, b: !!(r.flags & 1), o: r.flags >> 1 & 1, pts }; }));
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
globalThis.__game = { env: { tod: 'noon' }, weekday: 3 }; // a Wednesday: the weekday rush curve (weekends, holidays: tests/korea-weekend-traffic.mjs)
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


const RX = await import(new URL('../public/traffic-ext/regional.js', import.meta.url).href);
// 0) zones and hours
{
  for (const [name, la, lo] of RX.JAMS) { const x = (lo - O.lon) * O.kx, z = (O.lat - la) * O.kz; assert.equal(RX.jamZone(x, z, O), 1, name); assert.equal(RX.jamZone(x + 2000, z, O), 0, name + ' far'); assert.ok(RX.jamZone(x + 500, z, O) > 0 && RX.jamZone(x + 500, z, O) < 1, name + ' fades'); }
  assert.ok(RX.jamLevel(8) > 0.9 && RX.jamLevel(18) > 0.9, 'full at the peaks');
  assert.ok(RX.jamLevel(13) < 0.3 && RX.jamLevel(2) === 0 && RX.jamLevel(22) === 0, 'little at midday, none at night');
  assert.equal(RX.jamSpeed(14, 1), RX.JAM_V); assert.equal(RX.jamSpeed(14, 0), 14); assert.equal(RX.jamSpeed(3, 1), 3);
  console.log(`[PASS] 0. zones (${RX.JAMS.map(j => j[0]).join(', ')}), level 08 ${RX.jamLevel(8).toFixed(2)}, 13 ${RX.jamLevel(13).toFixed(2)}, 18 ${RX.jamLevel(18).toFixed(2)}, 02 ${RX.jamLevel(2)}`);
}
const npc = null;
const frame = () => T.update(1 / 30, st.pos, null, npc);
st.pos.set(X, 0, Z); T.onTeleport(st.pos); scene.userData.xs = xs; scene.userData.xsV = 1;
for (const k of order) loaded.set(k, full.get(k)); cc++;
globalThis.__game = { hour: 13, weekday: 3 };
for (let k = 0; k < 120; k++) { frame(); if (k % 10 === 0) await new Promise(r => setTimeout(r, 5)); }
// 1) the regional graph's edges round the junction carry the zone weight
const KE = T.graph.edges.filter(e => e.kr && !e.dead), inZ = KE.filter(e => e.jw >= 0.99), outZ = KE.filter(e => Math.hypot(e.mx - X, e.mz - Z) > 1200);
// urban expressway on-ramps and the expressway at their merge carry their own weight wherever they are (tests/regional-expressway-ramps.mjs)
const mergeN = new Set(KE.filter(e => e.jr).map(e => e.v)), rampW = e => e.jr || e.c === 1 && (mergeN.has(e.u) || mergeN.has(e.v));
assert.ok(inZ.length >= 20 && outZ.length && outZ.every(e => !e.jw || rampW(e)), `zone edges ${inZ.length}, none far away`);
console.log(`[PASS] 1. ${inZ.length} regional edges in the Seomyeon zone, ${outZ.length} beyond 1.2 km unflagged`);
// 2) traffic in the zone by hour: mean speed of cars on full-zone edges, cars standing (queues), and the fastest car there
const inside = a => a.active && !a.isBus && !a.hw && !a.police && !a.emg && a.edge?.jw >= 0.99;
const res = {};
for (const h of [2, 13, 8]) {
  globalThis.__game = { hour: h, weekday: 3 };
  let v = 0, n = 0, stop = 0, slow = 0, all = 0, top = 0, samples = 0;
  // Sampling twice a second misses a fast first frame on most respawns.
  const previous = new Map(T.agents.map(a => [a, a.spawnN]));
  const level = RX.jamLevel(h, 3);
  let births = 0, moving = 0, excess = 0;
  for (let k = 0; k < 120 * 30; k++) {
    frame(); if (k % 30 === 0) await new Promise(r => setTimeout(r, 1));
    if (h === 8) for (const a of T.agents) {
      if (a.spawnN === previous.get(a)) continue;
      previous.set(a, a.spawnN);
      if (!inside(a) || a.sr || a.pursuit) continue;
      births++;
      if (a.motion[1] > 0) moving++;
      excess = Math.max(excess, a.motion[1] - RX.jamSpeed(a.maxSpeed, level * a.edge.jw));
    }
    if (k >= 60 * 30 && k % 15 === 0) { samples++; for (const a of T.agents) if (inside(a)) { const s = a.motion[1]; v += s; n++; all++; if (s < 0.5) stop++; if (s < 5) slow++; top = Math.max(top, s); } }
  }
  if (h === 8) {
    console.log('[info] peak first frames', { births, moving, excess });
    assert.ok(moving > 0 && excess < 1e-5, 'new arrivals must already respect congestion speed');
  }
  res[h] = { v: v / Math.max(1, n), cars: all / samples, stop: stop / samples, slow: slow / samples, top };
  console.log(`[info] Seomyeon ${String(h).padStart(2, '0')}:00 zone: ${res[h].cars.toFixed(1)} cars, mean ${res[h].v.toFixed(1)} m/s, ${res[h].stop.toFixed(1)} standing, ${res[h].slow.toFixed(1)} under 5 m/s, fastest ${top.toFixed(1)} m/s (60 to 120 s after the hour is set)`);
}
assert.ok(res[8].v < res[13].v * 0.6 && res[8].v < res[2].v * 0.6, `slower at 08 (${res[8].v.toFixed(1)} m/s against ${res[13].v.toFixed(1)} at 13, ${res[2].v.toFixed(1)} at 02)`);
assert.ok(res[8].top < 9 && res[13].top > 12 && res[2].top > 12, 'held to a crawl at the peak, free flow at midday and night');
assert.ok(res[8].cars > res[13].cars * 1.2 && res[8].slow > res[13].slow * 1.5, `cars bunch up in the zone at 08 (${res[8].cars.toFixed(1)} cars, ${res[8].slow.toFixed(1)} slow against ${res[13].cars.toFixed(1)}, ${res[13].slow.toFixed(1)} at 13)`);
console.log('[PASS] 2. Seomyeon zone: crawl and queues at 08, free flow at midday and at night');
// Leave when the roads are empty and teleport back at rush hour, before the next update.
globalThis.__game.hour = 2;
st.pos.set(0, 0, 0);
T.onTeleport(st.pos);
frame();
globalThis.__game.hour = 8;
st.pos.set(X, 0, Z);
T.onTeleport(st.pos);
const first = T.agents.filter(a => inside(a) && !a.sr && !a.pursuit);
assert.ok(first.some(a => a.motion[1] > 0), 'cars moving immediately after teleport');
for (const a of first) assert.ok(a.motion[1] <= RX.jamSpeed(a.maxSpeed, RX.jamLevel(8, 3) * a.edge.jw) + 1e-5);
console.log('[PASS] 3. first frame on arrival at 08:00', first.length);
console.log('=== KOREA RUSH CONGESTION TESTS PASSED ===');
process.exit(0);
