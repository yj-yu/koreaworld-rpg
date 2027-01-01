// Intercity express coaches by Daejeon on the Gyeongbu (gpu-a shots-1213-j section 1: at 13:00 in 8 min 5 departures, 1 coach, never
// nearer than 371 m). public/traffic-ext/intercity.js entryFor: the coach comes in on the expressway the player is beside, part-way along
// its edge (entryS), out of view with a margin; more city pairs (estimated). src/traffic/index.js: the intercity slots are not thinned by
// the traffic level, and a coach that turns away from its destination is retired out of view.
// Real scene at 36.37031,127.44075 (harness of tests/korea-intercity-coaches.mjs), Wednesday 13:00, 8.5 min each:
//  1. the player 40 m from the expressway: 3 or more coach starts (8 or more over both runs), none in view or within 150 m, at least half passing within 50 m of the
//     player (either carriageway) and all within 250 m (routes that turn onto the other expressway at the junction pass on it), both
//     intercity slots used;
//  2. the player 110 m from the expressway, as in the shot: 3 or more starts, none in view or within 150 m, half within 160 m, all 250 m;
//  3. no coach stays about for more than 3 min (no circling).
// Run: node tests/korea-intercity-daejeon.mjs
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

// the Daejeon shot spot (gpu-a shots-1213-j 1), the Gyeongbu east of Daejeon
const LAT = 36.37031, LON = 127.44075, X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), full = new Map();
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
  // streamer roadSegs shape: { c, w, o, pts: [[x, z], ...] }
  full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, o: r.flags & RFLAG_ONEWAY ? 1 : 0, f: r.flags, bridge: !!(r.flags & RFLAG_BRIDGE), pts }; }));
}
const nRoads = [...full.values()].reduce((s, a) => s + a.filter(r => r.c <= 4).length, 0);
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
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
const frame = (dt = 1 / 30) => T.update(dt, st.pos, null, null);
st.pos.set(X, 0, Z); T.onTeleport(st.pos); scene.userData.xs = xs; scene.userData.xsV = 1;
for (const k of order) loaded.set(k, full.get(k)); cc++;
globalThis.__game.hour = 10;
for (let k = 0; k < 40; k++) { frame(); await new Promise(r => setTimeout(r, 20)); }
// the player OFF m off the middle of the expressway edge nearest the scene centre (set by place())
const ex = T.graph.edges.filter(e => e.kr && !e.dead && e.c === 0).sort((a, b) => Math.hypot(a.mx - X, a.mz - Z) - Math.hypot(b.mx - X, b.mz - Z))[0];
let PX = 0, PZ = 0;
const place = async off => { PX = ex.mx - ex.dz0 * off; PZ = ex.mz + ex.dx0 * off; st.pos.set(PX, 0, PZ); T.onTeleport(st.pos); for (let k = 0; k < 40; k++) { frame(); await new Promise(r => setTimeout(r, 20)); } };
const unseenAt = (x, z) => { const ca = (st.camYaw ?? st.yaw - Math.PI) + Math.PI, dx = x - PX, dz = z - PZ, d2 = dx * dx + dz * dz; return d2 > 9e4 || dx * Math.sin(ca) + dz * Math.cos(ca) < 0.35 * Math.sqrt(d2); };
const run = async (hour, sec) => {
  globalThis.__game.hour = hour;
  const r = { slots: new Set(), long: 0, starts: 0, badStart: 0, on0: 0, all: 0, near: 0, trips: new Map(), toward: 0, tw: 0, stands: 0, loopIc: 0 };
  const spawnN = new Map(T.agents.filter(a => a.ic).map(a => [a, a.spawnN]));
  for (let k = 0; k < sec * 10; k++) {
    frame(0.1);
    if (k % 100 === 0) await new Promise(r => setTimeout(r, 2));
    for (const a of T.agents) {
      if (!a.hw) continue;
      if (a.slot < 4 && a.ic) r.loopIc++;
      if (!a.ic || !a.active) continue;
      const m = a.motion, x = m[4], z = m[6], d = Math.hypot(x - PX, z - PZ);
      if (a.spawnN !== spawnN.get(a)) { spawnN.set(a, a.spawnN); r.starts++; r.slots.add(a.slot); if (d < 150 || !unseenAt(x, z)) r.badStart++; }
      r.all++; if (a.edge.c === 0) r.on0++;
      const id = a.slot * 1000 + a.spawnN, t = r.trips.get(id) || { min: 1e9, t: 0, at: k / 10 }; t.min = Math.min(t.min, d); t.t += 0.1; r.trips.set(id, t);
      if (m[1] > 5) { r.tw++; if (m[7] * (a.icX - x) + m[8] * (a.icZ - z) > 0) r.toward++; }
      if (m[2] > 0 && a.edge.ts > 0) r.stands++;
    }
  }
  r.near = [...r.trips.values()].filter(t => t.min < 150).length;
  return r;
};

const res = [];
let all = 0;
for (const [off, near] of [[40, 50], [110, 160]]) {
  await place(off);
  const r = await run(13, 510), // the third start at 110 m fell at 474 s; signals up the road move it by some seconds
     trips = [...r.trips.values()].filter(t => t.at < 480); // a coach that came in at the very end has not passed yet
  res.push(`${off} m off: ${r.starts} starts (${r.badStart} in view or within 150 m), slots ${[...r.slots].join(',')}, nearest pass ${trips.map(t => Math.round(t.min)).join('/')} m, longest ${Math.max(...trips.map(t => t.t)).toFixed(0)} s about`);
  assert.ok(r.starts >= 3, `${off} m: coaches come by (${r.starts} in 8.5 min)`); all += r.starts;
  assert.equal(r.badStart, 0, `${off} m: starts out of view and 150 m or more away`);
  assert.ok(trips.every(t => t.min < 250) && trips.filter(t => t.min < near).length >= trips.length / 2, `${off} m: coaches pass on this expressway (half within ${near} m) or the branch at the junction (within 250 m) (${trips.map(t => Math.round(t.min))})`);
  assert.ok(trips.every(t => t.t < 180), `${off} m: none circles (${trips.map(t => t.t.toFixed(0))} s)`);
  if (off === 40) assert.ok(r.slots.size >= 2, `both intercity slots run (${[...r.slots]})`);
}
assert.ok(all >= 8, `coaches come by (${all} in 17 min)`);
for (const s of res) console.log('[info] Daejeon Gyeongbu 13:00, 8.5 min, ' + s);
console.log(`[info] ${JSON.stringify(T.stats().intercity)}`);
console.log('[PASS] 1. beside the expressway  2. 110 m off, as in the shot  3. no circling');
console.log('=== KOREA INTERCITY DAEJEON TESTS PASSED ===');
process.exit(0);
