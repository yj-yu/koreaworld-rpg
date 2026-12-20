// Regional rush hours: car density in regional cities follows the in-game hour (public/traffic-ext/regional.js rushDensity, an estimated
// hourly road traffic profile). Measured at Seomyeon, Busan (real public/korea tiles, offline): cars per km of regional road within
// 500 m at 08, 13, 18 and 02. Also checks the profile's peak hours against the repo's seoulsim weekday departure histogram.
// Before, regional density followed the 4 lighting presets only (night 0.5, noon 0.8, morning and sunset 1).
// Run: node tests/korea-rush-hours.mjs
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
// 0) the profile's peaks sit where the seoulsim weekday departures peak (morning 07 to 09, evening 17 to 19), the small hours are quiet
{
  const dep = JSON.parse(fs.readFileSync(new URL('../public/data/news/pulse.json', import.meta.url), 'utf8')).dep;
  const am = a => [6, 7, 8, 9, 10].reduce((b, h) => (a[h] > a[b] ? h : b), 6), pm = a => [15, 16, 17, 18, 19, 20].reduce((b, h) => (a[h] > a[b] ? h : b), 15);
  const S = RX.RUSH_SHARE;
  console.log(`[info] morning peak: profile ${am(S)} h, seoulsim departures ${am(dep)} h; evening peak: profile ${pm(S)} h, departures ${pm(dep)} h`);
  assert.ok(Math.abs(am(S) - am(dep)) <= 1 && Math.abs(pm(S) - pm(dep)) <= 1, 'profile peaks within an hour of the seoulsim departure peaks');
  assert.ok(RX.rushDensity(2) < 0.25 && RX.rushDensity(13) < RX.rushDensity(8) && RX.rushDensity(13) < RX.rushDensity(18), 'quiet night, working day below the peaks');
  console.log('[PASS] 0. hourly profile peaks agree with the repo departure histogram');
}
const npc = null;
const frame = () => T.update(1 / 30, st.pos, null, npc);
st.pos.set(X, 0, Z); T.onTeleport(st.pos); scene.userData.xs = xs; scene.userData.xsV = 1;
for (const k of order) loaded.set(k, full.get(k)); cc++;
globalThis.__game = { hour: 13, weekday: 3 };
for (let k = 0; k < 120; k++) { frame(); if (k % 10 === 0) await new Promise(r => setTimeout(r, 5)); }
// road km within 500 m (regional edges, each direction counted once: an undirected way is one km here)
const R = 500, seen = new Set(); let km = 0;
for (const e of T.graph.edges) {
  if (!e.kr || e.dead) continue;
  const key = [e.u, e.v].sort().join(',') + ':' + e.L.toFixed(0); if (seen.has(key)) continue; seen.add(key);
  for (let j = 0; j + 3 < e.pts.length; j += 2) { const mx = (e.pts[j] + e.pts[j + 2]) / 2 - X, mz = (e.pts[j + 1] + e.pts[j + 3]) / 2 - Z; if (mx * mx + mz * mz < R * R) km += Math.hypot(e.pts[j + 2] - e.pts[j], e.pts[j + 3] - e.pts[j + 1]) / 1000; }
}
const cars = () => T.agents.filter(a => a.active && !a.isBus && !a.hw && Math.hypot(a.motion[4] - X, a.motion[6] - Z) < R).length;
const res = {};
for (const h of [8, 13, 18, 2]) {
  globalThis.__game = { hour: h, weekday: 3 };
  let sum = 0, n = 0;
  for (let k = 0; k < 150 * 30; k++) { frame(); if (k % 30 === 0) await new Promise(r => setTimeout(r, 1)); if (k >= 90 * 30 && k % 15 === 0) { sum += cars(); n++; } }
  const st2 = T.stats().rush;
  res[h] = sum / n / km;
  console.log(`[info] Seomyeon ${String(h).padStart(2, '0')}:00 density ${st2.density.toFixed(2)}: ${(sum / n).toFixed(0)} cars within ${R} m on ${km.toFixed(1)} km of road = ${res[h].toFixed(2)} cars/km (mean of 90 to 150 s after the hour is set)`);
}
assert.ok(res[8] > res[13] * 1.08 && res[18] > res[13] * 1.08, 'morning and evening peaks above midday');
assert.ok(res[2] < res[8] * 0.35, 'quiet night at 02');
console.log('[PASS] 1. regional car density follows the in-game hour (peaks at 08 and 18, quiet at 02)');
// Skip to night with a distant car in the shot. A thinning pass must leave
// that car in place until the camera turns away, even if the driver is off duty.
const offAtNight = new Set(T.agents.filter(a => a.off));
globalThis.__game.hour = 18;
for (let k = 0; k < 180; k++) frame();
const distant = () => T.agents.find(a => {
  const d = Math.hypot(a.motion[4] - X, a.motion[6] - Z);
  return a.active && !a.off && offAtNight.has(a) && !a.isBus && !a.fz && a.edge?.kr && d > 160 && d < 200;
});
// which car is in the 160 to 200 m ring at one given frame is chance: keep driving (up to a minute) until one is
let candidate = distant();
for (let k = 0; k < 1800 && !candidate; k++) { frame(); candidate = distant(); }
assert.ok(candidate, 'a night shift car 160 to 200 m away at 18:00');
const cam = new THREE.PerspectiveCamera(55, 1, .5, 1000);
cam.position.set(X, 2, Z);
const m = candidate.motion, birth = candidate.spawnN;
const face = sign => {
  cam.lookAt(X + sign * (m[4] - X), m[5], Z + sign * (m[6] - Z));
  cam.updateMatrixWorld();
  scene.onBeforeRender(null, scene, cam);
  frame();
};
globalThis.__game.hour = 2;
face(1);
assert.ok(candidate.off && candidate.active && candidate.spawnN === birth, 'keep the visible car at night');
face(-1);
assert.ok(!candidate.active, 'remove off-duty traffic once out of shot');
console.log('=== KOREA RUSH HOURS TESTS PASSED ===');
