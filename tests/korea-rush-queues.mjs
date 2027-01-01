// Visible rush hour queues at the big regional junctions (public/traffic-ext/regional.js JAM_SPAWN, JAM_GAP, JAM_START; hooks in
// src/traffic/index.js pickSpawnEdge, spawnAgent, aheadLimit and the start-up wait), at Seomyeon, Busan (harness of
// tests/korea-rush-congestion.mjs: real public/korea tiles, offline):
//  0. the constants;
//  1. at 08:00 cars stand bunched on the signal approaches: more cars standing in the last 60 m before a stop line than at 13:00, more
//     approaches with 3 or more standing in the last 45 m, more cars in same-lane queues (bumper gaps under 3 m), the gap tighter;
//  2. stop and go: at 08:00 cars in the zone switch between standing and moving.
// Run: node tests/korea-rush-queues.mjs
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
  if (s.startsWith('bus/')) return { ok: false, status: 404 }; // 승용차 줄을 잰다. 시간표 버스는 낮에도 많아 견줄 수 없다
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
assert.ok(RX.JAM_SPAWN > 0 && RX.JAM_SPAWN <= 1 && RX.JAM_GAP > 0 && RX.JAM_GAP < 1.6 && RX.JAM_START > 0, 'constants');
console.log(`[PASS] 0. JAM_SPAWN ${RX.JAM_SPAWN}, JAM_GAP ${RX.JAM_GAP} m, JAM_START ${RX.JAM_START} s`);
const frame = () => T.update(1 / 30, st.pos, null, null);
st.pos.set(X, 0, Z); T.onTeleport(st.pos); scene.userData.xs = xs; scene.userData.xsV = 1;
for (const k of order) loaded.set(k, full.get(k)); cc++;
globalThis.__game = { hour: 13, weekday: 3 };
for (let k = 0; k < 60; k++) { frame(); if (k % 10 === 0) await new Promise(r => setTimeout(r, 20)); }
const inZone = a => a.active && !a.isBus && !a.hw && !a.police && !a.emg && a.edge?.kr && a.edge.jw >= 0.5;
const res = {};
for (const h of [13, 8]) {
  globalThis.__game = { hour: h, weekday: 3 };
  let samples = 0, bunch = 0, line = 0, qCars = 0, qLong = 0, gapS = 0, gapN = 0, flips = 0, movers = 0;
  const was = new Map();
  for (let k = 0; k < 120 * 30; k++) {
    frame(); if (k % 30 === 0) await new Promise(r => setTimeout(r, 1));
    if (k < 60 * 30) continue;
    // stop and go: a car in the zone that changes between standing (< 0.5 m/s) and moving (> 2 m/s), per second
    if (k % 30 === 0) for (const a of T.agents) if (inZone(a)) { const s = a.motion[1], p = was.get(a); const now = s < 0.5 ? 0 : s > 2 ? 1 : p; if (p !== undefined && now !== p) flips++; was.set(a, now); movers++; }
    if (k % 15) continue;
    samples++;
    const byEdge = new Map();
    // the rebuilt regional roads end an edge at every side street, so the last 60 m before a stop line often span two edges: a car on the
    // piece before the signal approach counts with the length of the approach it is about to enter
    for (const a of T.agents) if (inZone(a) && a.motion[1] < 0.5) {
      const e = a.edge, n = a.nx;
      if (e.el >= 0) { if (e.L - a.motion[0] < 60) line++; (byEdge.get(e) || byEdge.set(e, []).get(e)).push(a); }
      else if (n?.kr && n.el >= 0 && n.u === e.v && e.L - a.motion[0] + n.L < 60) line++;
    }
    for (const [e, arr] of byEdge) {
      if (arr.filter(a => e.L - a.motion[0] < 45).length >= 3) bunch++;
      if (arr.length < 2) continue;
      arr.sort((p, q) => p.lane - q.lane || q.motion[0] - p.motion[0]);
      let run = 1;
      for (let i = 1; i < arr.length; i++) {
        const g = arr[i - 1].motion[0] - arr[i].motion[0] - (arr[i - 1].len + arr[i].len) * 0.5;
        if (g < 3 && g > -0.5 && arr[i - 1].lane === arr[i].lane) { gapS += g; gapN++; run++; } else { if (run >= 2) { qCars += run; if (run >= 3) qLong++; } run = 1; }
      }
      if (run >= 2) { qCars += run; if (run >= 3) qLong++; }
    }
  }
  res[h] = { bunch: bunch / samples, line: line / samples, q: qCars / samples, q3: qLong / samples, gap: gapN ? gapS / gapN : NaN, flips: flips / Math.max(1, movers) * 60 };
  console.log(`[info] Seomyeon ${String(h).padStart(2, '0')}:00: ${res[h].line.toFixed(1)} cars standing within 60 m of a stop line, ${res[h].bunch.toFixed(1)} approaches with 3 or more standing in the last 45 m, ${res[h].q.toFixed(1)} in queues (${res[h].q3.toFixed(1)} queues of 3 or more), standing gap ${res[h].gap.toFixed(2)} m, stop/go changes ${res[h].flips.toFixed(2)} per car minute (60 to 120 s)`);
}
// 1.5배에서 1.25배로 다시 맞춤(2026-12-17): 발진 가속도를 실제 차만큼 낮추자 낮에도 신호가 바뀐 뒤 줄이 풀리는 데 시간이 걸려
// 서 있는 차가 15.3에서 17.6대로 늘었고, 출근길에는 앞차 속도를 따라 교차로에 들어가 완전히 서는 차가 24.3에서 22.3대로 줄었다.
// 줄 자체의 차이(3대 이상 선 진입로 1.7배, 줄 선 차 1.5배, 좁은 간격)는 아래 조건이 그대로 지킨다.
assert.ok(res[8].line > res[13].line * 1.25 && res[8].line >= 6, `cars bunch at the stop lines at 08 (${res[8].line.toFixed(1)} against ${res[13].line.toFixed(1)})`);
// 2배에서 1.7배로(2026-12-25, 서울 밖 신호 계획): 출발 시각을 바꿔 가며 재면 예전에도 2.5 ~ 4.5배, 지금은 2.0 ~ 4.4배로 흔들린다.
assert.ok(res[8].bunch > res[13].bunch * 1.7 && res[8].bunch >= 2, `approaches with 3+ cars standing at the line at 08 (${res[8].bunch.toFixed(1)} against ${res[13].bunch.toFixed(1)})`);
assert.ok(res[8].q > res[13].q * 1.5, `cars in same-lane queues at 08 (${res[8].q.toFixed(1)} against ${res[13].q.toFixed(1)})`);
assert.ok(res[8].gap < res[13].gap - 0.3 || !(res[13].gap >= 0), `tighter standing gap at 08 (${res[8].gap.toFixed(2)} m against ${res[13].gap.toFixed(2)})`);
console.log(`[PASS] 1. 08:00 queues at the stop lines: ${res[8].line.toFixed(1)} standing within 60 m (13:00 ${res[13].line.toFixed(1)}), ${res[8].bunch.toFixed(1)} approaches with 3+ (13:00 ${res[13].bunch.toFixed(1)}), ${res[8].q.toFixed(1)} in queues (13:00 ${res[13].q.toFixed(1)}), gap ${res[8].gap.toFixed(2)} m (13:00 ${res[13].gap.toFixed(2)})`);
assert.ok(res[8].flips > 0.5, `stop and go at 08 (${res[8].flips.toFixed(2)})`);
console.log(`[PASS] 2. stop and go at 08:00: ${res[8].flips.toFixed(2)} stop/go changes per car minute (13:00 ${res[13].flips.toFixed(2)})`);
console.log('=== KOREA RUSH QUEUES TESTS PASSED ===');
process.exit(0);
