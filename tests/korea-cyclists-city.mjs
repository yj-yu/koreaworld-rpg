// Regional cyclists beyond the bank paths (public/traffic-ext/cyclists-city.js, run by regional.js cyclists() next to cyclists.js):
//  0. the daytime window and the cycling city levels (Sejong, Changwon, Daejeon; none in Busan);
//  1. river park paths (public/props/river-parks.json): riders on the cycle and shared paths at midday, on the path surface, none at night;
//  2. city streets through the traffic manager at Dunsan, Daejeon (real public/korea tiles, offline; harness of tests/korea-rush-hours.mjs):
//     street riders on the regional graph at the right kerb at midday, placed out of view, none at 23:00.
// Run: node tests/korea-cyclists-city.mjs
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
// Dunsan, Daejeon (a cycling city; Busan's zero street level is part 0)
const LAT = 36.3513, LON = 127.3845, X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), full = new Map();
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
  // streamer roadSegs shape: { c, w, o, pts: [[x, z], ...] }
  full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
}
const nRoads = [...full.values()].reduce((s, a) => s + a.filter(r => r.c <= 4).length, 0);
assert.ok(nRoads > 300, `real Dunsan near chunks carry city roads (${nRoads})`);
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
T.update(1 / 30, st.pos, null, null);
const seoulBusCol = T.agents.filter(a => a.isBus).map(a => a.im.getColorAt(a.slot, new THREE.Color()).getHex()), seoulLines = T.agents.filter(a => a.isBus).map(a => a.l0?.no);


const CY = await import(new URL('../public/traffic-ext/cyclists-city.js', import.meta.url).href);
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
// 0) hours and cities
{
  for (const [h, v] of [[5, 0], [6.5, 0.5], [7, 1], [12, 1], [19, 1], [20, 0.5], [21, 0], [23, 0], [NaN, 0]]) assert.ok(Math.abs(CY.dayRide(h) - v) < 1e-9, `dayRide ${h}`);
  for (const [name, la, lo, , lv] of CY.BIKE_CITIES) { const [x, z] = toXZ(la, lo), c = CY.cityLevel(x, z, O); assert.ok(c.name === name && Math.abs(c.w - lv) < 1e-9, name); }
  const [bx, bz] = toXZ(35.1578, 129.0597); assert.equal(CY.cityLevel(bx, bz, O).w, 0, 'Busan is not a cycling city here');
  console.log('[PASS] 0. daytime 07:00 to 19:00 (none before 06:00 or after 21:00); street levels ' + CY.BIKE_CITIES.map(c => c[0] + ' ' + c[4]).join(', '));
}
// 1) park paths, a fake world: flat ground at 1 m, everything out of view, no street graph
{
  const parks = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/props/river-parks.json'), 'utf8'));
  const G1 = 1, C = CY.createCityCyclists(parks, { THREE, scene: new THREE.Scene(), heightAt: () => G1, unseen: () => true, lowSpec: false, graph: null, origin: O });
  assert.ok(C.paths.length >= 4 && C.paths.every(p => p.L >= 60), `park cycle paths ${C.paths.length}`);
  const pa = C.paths.find(p => p.river === 'gapcheon') || C.paths[0], m = pa.p.length >> 2 << 1, PX = pa.p[m] + 20, PZ = pa.p[m + 1];
  const lines = C.paths;
  const offLine = (x, z) => { let b = Infinity; for (const q of lines) for (let j = 0; j + 3 < q.p.length; j += 2) { const p = q.p, dx = p[j + 2] - p[j], dz = p[j + 3] - p[j + 1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - p[j]) * dx + (z - p[j + 1]) * dz) / L2)); b = Math.min(b, Math.hypot(x - p[j] - t * dx, z - p[j + 1] - t * dz)); } return b; };
  let t = 0, most = 0, worst = 0, yOK = true;
  for (let k = 0; k < 60 * 10; k++) { t += 0.1; C.update(0.1, PX, PZ, 12, t); most = Math.max(most, C.stats.park); for (const r of C.riders) if (r.on) { const [x, y, z] = C.pose(r); worst = Math.max(worst, offLine(x, z)); if (Math.abs(y - G1 - 0.05) > 1e-9) yOK = false; } }
  assert.ok(most >= 4 && C.stats.street === 0, `park riders at 12:00 (${most})`);
  assert.ok(worst < 1.6 && yOK, `on the park paths (${worst.toFixed(2)} m off a line), on the surface`);
  for (let k = 0; k < 120 * 10; k++) { t += 0.1; C.update(0.1, PX, PZ, 23, t); }
  assert.equal(C.stats.riding, 0, 'nobody at 23:00');
  C.dispose();
  console.log(`[PASS] 1. ${C.paths.length} park cycle and shared paths: up to ${most} riders at 12:00 by the ${pa.river}, ${worst.toFixed(2)} m from a path line at most, none at 23:00`);
}
// 2) city streets at Dunsan through the traffic manager
const frame = () => T.update(1 / 30, st.pos, null, null);
st.pos.set(X, 0, Z); T.onTeleport(st.pos); scene.userData.xs = xs; scene.userData.xsV = 1;
for (const k of order) loaded.set(k, full.get(k)); cc++;
globalThis.__game = { hour: 12 };
for (let k = 0; k < 60; k++) { frame(); if (k % 10 === 0) await new Promise(r => setTimeout(r, 20)); }
// 서울 자전거(seoulCyclists)도 같은 이름의 메시를 만든다(지방에서는 비어 있다). 이름이 같은 메시 가운데 탄 사람이 있는 것을 본다.
const cyMesh = () => { let hit = null, any = null; scene.traverse(o => { if (o.name === 'regional-cyclists-city') { any ||= o; if (!hit && o.cyclists?.some(r => r.on)) hit = o; } }); return hit || any; };
const inView = (x, z) => { const ca = (st.camYaw ?? st.yaw - Math.PI) + Math.PI, dx = x - X, dz = z - Z, d = Math.hypot(dx, dz); return d < 300 && dx * Math.sin(ca) + dz * Math.cos(ca) > 0.35 * d; };
const M4 = new THREE.Matrix4(), V3 = new THREE.Vector3();
const res = {};
const KE = T.graph.edges.filter(e => e.kr && !e.dead && e.c >= 2 && e.c <= 4);
// 밤으로 바뀔 때 눈앞을 지나던 사람은 사라지지 않고 타고 나가서 SPAWN_MIN(160 m) 밖에서 빠진다(가장 느린 3.8 m/s로 42초).
// 그래서 23시는 45초 뒤부터 재고, 이미 타고 있던 사람은 새로 나타난 것으로 세지 않는다(seen을 시간대 사이에 잇는다).
const seen = new Set();
for (const h of [12, 23]) {
  globalThis.__game = { hour: h };
  const from = h === 23 ? 45 : 30; let popIn = 0, sum = 0, n = 0, kerbBad = 0, kerbN = 0;
  for (let k = 0; k < 90 * 30; k++) {
    frame(); if (k % 30 === 0) await new Promise(r => setTimeout(r, 1));
    const m = cyMesh(); if (!m) continue;
    for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M4); V3.setFromMatrixPosition(M4); if (V3.y > -9000) { if (!seen.has(i) && inView(V3.x, V3.z)) popIn++; seen.add(i); } else seen.delete(i); }
    if (k >= from * 30 && k % 15 === 0) {
      const s = T.stats().cyclists?.city; sum += s?.street || 0; n++;
      // every rider off the park paths sits at the kerb of a regional city street: |distance to its line - (half width - 0.7)| < 0.25
      const m2 = cyMesh();
      for (let i = 0; m2 && i < m2.count; i++) {
        m2.getMatrixAt(i, M4); V3.setFromMatrixPosition(M4); if (V3.y < -9000) continue;
        let ok = false;
        for (const e of KE) { if (Math.abs(e.mx - V3.x) > e.L + 20 || Math.abs(e.mz - V3.z) > e.L + 20) continue; const want = Math.max(1, (e.w || 6) / 2 - 0.7); for (let j = 0; j + 3 < e.pts.length && !ok; j += 2) { const ax = e.pts[j], az = e.pts[j + 1], dx = e.pts[j + 2] - ax, dz = e.pts[j + 3] - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((V3.x - ax) * dx + (V3.z - az) * dz) / L2)); if (Math.abs(Math.hypot(V3.x - ax - t * dx, V3.z - az - t * dz) - want) < 0.25) ok = true; } if (ok) break; }
        kerbN++; if (!ok) kerbBad++;
      }
    }
  }
  res[h] = sum / Math.max(1, n);
  console.log(`[info] Dunsan ${h}:00: mean ${res[h].toFixed(1)} street riders (${from} to 90 s), appeared in view ${popIn}, kerb checks ${kerbN} (${kerbBad} off)`);
  assert.equal(popIn, 0, 'riders appear only out of view');
  assert.equal(kerbBad, 0, 'street riders at the kerb of a city street');
}
assert.ok(res[12] >= 2 && res[23] < 0.2, `street riders at 12:00, none at 23:00 (${JSON.stringify(res)})`);
console.log(`[PASS] 2. Dunsan streets: ${res[12].toFixed(1)} riders at 12:00, ${res[23].toFixed(1)} at 23:00, placed out of view, at the kerb`);
process.exit(0);
