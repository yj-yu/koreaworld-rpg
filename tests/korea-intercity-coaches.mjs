// Intercity express coaches on the expressways between the metro cities (public/traffic-ext/intercity.js, estimated routes and
// timetable; src/traffic/index.js coach slots 4 and up; scripts/patches/intercity-coaches.mjs: 6 coach agents).
//  1. pure: the planner on a made-up straight expressway between Daejeon and Daegu: edges heading to Daegu serve the directions towards
//     Daegu and Busan (Seoul to Daegu, Seoul to Busan, Daejeon to Daegu ...), edges the other way the opposite ones, a city road none;
//     departures come every H = service time / departures per day; none out of service hours
//  2. the real Yuseong scene (harness of tests/korea-regional-coaches.mjs, real public/korea tiles, terminal loop on): the player beside
//     the expressway, 10:00, 10 min: 3 or more intercity coach starts, each out of view and 150 m or more away, the coaches on
//     expressway edges at least 95 % of the time, coming within 150 m of the player, heading towards their destination city, never
//     standing at the terminal stop; coach slots 0 to 3 stay on the terminal loop (no ic flag); 02:00: no start
// Run: node tests/korea-intercity-coaches.mjs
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

import { createIntercity, CITIES, ROUTES, SERVICE_S } from '../public/traffic-ext/intercity.js';

// 1. pure
{
  const Og = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 }, IC = createIntercity({ origin: Og });
  const p = c => [(CITIES[c][3] - Og.lon) * Og.kx, (Og.lat - CITIES[c][2]) * Og.kz], [ax, az] = p('daejeon'), [bx, bz] = p('daegu');
  const mk = (id, x0, z0, x1, z1, c) => { const L = Math.hypot(x1 - x0, z1 - z0); return { id, u: id * 2, v: id * 2 + 1, c, pts: [x0, z0, x1, z1], L, mx: (x0 + x1) / 2, mz: (z0 + z1) / 2, dx0: (x1 - x0) / L, dz0: (z1 - z0) / L, dead: false, icr: null }; };
  const t = 0.4, mx = ax + (bx - ax) * t, mz = az + (bz - az) * t, ux = (bx - ax) / Math.hypot(bx - ax, bz - az), uz = (bz - az) / Math.hypot(bx - ax, bz - az);
  // a 500 m piece each way, from 600 m upstream to 100 m before the player, and a city road
  const E = [mk(0, mx - ux * 600, mz - uz * 600, mx - ux * 100, mz - uz * 100, 0), mk(1, mx + ux * 600, mz + uz * 600, mx + ux * 100, mz + uz * 100, 0), mk(2, mx - 400, mz, mx - 200, mz, 2)];
  const S = IC.plan(E, 0), names = r => (r || []).map(k => IC.dirs[k].f + '-' + IC.dirs[k].t).sort();
  console.log(`[info] made-up expressway between Daejeon and Daegu: towards Daegu ${names(E[0].icr).join(' ')}; back ${names(E[1].icr).join(' ')}; directions here ${S.dirs}`);
  assert.ok(names(E[0].icr).includes('seoul-busan') && names(E[0].icr).includes('daejeon-daegu') && names(E[0].icr).includes('seoul-daegu'), 'towards Daegu: Seoul to Busan, Seoul to Daegu, Daejeon to Daegu');
  assert.ok(names(E[1].icr).includes('busan-seoul') && names(E[1].icr).includes('daegu-daejeon'), 'the other way: the opposite directions');
  assert.ok(!names(E[0].icr).some(n => names(E[1].icr).includes(n)), 'no direction on both carriageways');
  assert.equal(E[2].icr, null, 'a city road serves none');
  const k = IC.dirs.findIndex(d => d.f === 'seoul' && d.t === 'busan'), d = IC.dirs[k];
  assert.ok(Math.abs(d.H - SERVICE_S / ROUTES.find(r => r[0] === 'seoul' && r[1] === 'busan')[2]) < 1e-6 && IC.entryFor(k, mx, mz, () => true) === E[0], 'headway from departures per day; entry upstream');
  let n = 0; IC.due(0, 10); for (let s = 1; s <= d.H * 5; s += 1) { const o = IC.due(s, 10); for (const q of o) if (q.k === k) { n++; IC.took(k); } }
  assert.equal(n, 5, 'one departure per headway');
  let m = 0; for (let s = d.H * 6; s <= d.H * 9; s += 1) m += IC.due(s, 2.5).length;
  assert.equal(m, 0, 'no departure at night');
  console.log('[PASS] 1. planner: corridor and heading pick the directions, headway timetable, service hours');
}

// 2. Yuseong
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
// the player beside the expressway: 40 m off the middle of the expressway edge nearest the scene centre
const ex = T.graph.edges.filter(e => e.kr && !e.dead && e.c === 0).sort((a, b) => Math.hypot(a.mx - X, a.mz - Z) - Math.hypot(b.mx - X, b.mz - Z))[0];
const PX = ex.mx - ex.dz0 * 40, PZ = ex.mz + ex.dx0 * 40;
st.pos.set(PX, 0, PZ); T.onTeleport(st.pos);
for (let k = 0; k < 40; k++) { frame(); await new Promise(r => setTimeout(r, 20)); }
const unseenAt = (x, z) => { const ca = (st.camYaw ?? st.yaw - Math.PI) + Math.PI, dx = x - PX, dz = z - PZ, d2 = dx * dx + dz * dz; return d2 > 9e4 || dx * Math.sin(ca) + dz * Math.cos(ca) < 0.35 * Math.sqrt(d2); };
const run = async (hour, sec) => {
  globalThis.__game.hour = hour;
  const r = { starts: 0, badStart: 0, on0: 0, all: 0, near: 0, trips: new Map(), toward: 0, tw: 0, stands: 0, loopIc: 0 };
  const spawnN = new Map(T.agents.filter(a => a.ic).map(a => [a, a.spawnN]));
  for (let k = 0; k < sec * 10; k++) {
    frame(0.1);
    if (k % 100 === 0) await new Promise(r => setTimeout(r, 2));
    for (const a of T.agents) {
      if (!a.hw) continue;
      if (a.slot < 4 && a.ic) r.loopIc++;
      if (!a.ic || !a.active) continue;
      const m = a.motion, x = m[4], z = m[6], d = Math.hypot(x - PX, z - PZ);
      if (a.spawnN !== spawnN.get(a)) { spawnN.set(a, a.spawnN); r.starts++; if (d < 150 || !unseenAt(x, z)) r.badStart++; }
      r.all++; if (a.edge.c === 0) r.on0++;
      const id = a.slot * 1000 + a.spawnN, t = r.trips.get(id) || { min: 1e9 }; t.min = Math.min(t.min, d); r.trips.set(id, t);
      if (m[1] > 5) { r.tw++; if (m[7] * (a.icX - x) + m[8] * (a.icZ - z) > 0) r.toward++; }
      if (m[2] > 0 && a.edge.ts > 0) r.stands++;
    }
  }
  r.near = [...r.trips.values()].filter(t => t.min < 150).length;
  return r;
};
const r = await run(10, 600), S = T.stats().intercity;
console.log(`[info] Yuseong beside the expressway, 10:00, 10 min: directions here ${S.here.join(' ')}; ${r.starts} intercity coach starts (${r.badStart} in view or within 150 m), ${(100 * r.on0 / r.all).toFixed(1)} % of coach time on expressway edges, ${r.near} of ${r.trips.size} trips passing within 150 m, heading towards the destination ${(100 * r.toward / r.tw).toFixed(1)} %, terminal stands ${r.stands}`);
assert.ok(S.here.length >= 2, 'route directions pass here');
assert.ok(r.starts >= 3, `intercity coaches come by (${r.starts})`);
assert.equal(r.badStart, 0, 'they start out of view and 150 m or more away');
assert.ok(r.on0 / r.all >= 0.95, 'on the expressway');
assert.ok(r.near >= 2, 'they pass the player');
assert.ok(r.toward / r.tw >= 0.9, 'heading towards their destination city');
assert.equal(r.stands, 0, 'no call at the terminal');
assert.equal(r.loopIc, 0, 'coach slots 0 to 3 stay terminal coaches');
console.log('[PASS] 2. Yuseong: intercity coaches come by on the expressway at intervals, towards their destination');
const n = await run(2, 300);
console.log(`[info] 02:00, 5 min: ${n.starts} intercity coach starts`);
assert.equal(n.starts, 0, 'none at night');
console.log('[PASS] 3. none at night');
process.exit(0);
