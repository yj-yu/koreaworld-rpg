// 야간 점멸 신호(public/traffic-ext/regional.js flashOn, flashLights; src/traffic/index.js nightFlash): 0~5시, 4차로 이하 교차로는 주도로 황색 점멸,
//   부도로 적색 점멸(정지선에서 일시정지 뒤 진행), 보행등 꺼짐. 5시부터 정상 신호
//  1. flashOn 시간 경계, flashLights 폭, 축, 대각선 횡단 규칙, 길 중간 횡단보도 신호(e.ms)
//  2. 대전 둔산 2시: 점멸 교차로가 있고 넓은 교차로는 정상; 점멸 교차로는 한 축 진행 한 축 정지로 고정, 보행등 꺼짐; 부도로 차가 정지선에
//     섰다가 지나감(적색에 갇히지 않음); 머리 등 색이 0.5초마다 켜짐과 꺼짐(2)
//  3. 같은 곳 12시: 점멸 없음(정상 주기)
//  4. 자율주행(autopilot.js)과 보행자(pedGo) 처리 문자열
// 실행: node tests/night-flash.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack, parkedGeometry } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^file:\/\/.*?\/public\//, '').replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
const TM = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
setTrafficMeta(TM);
await loadTrafficPack('models/traffic-pack.fmb');

const R = await import('../public/traffic-ext/regional.js');
// 1) 규칙
for (const [h, v] of [[0, true], [2.5, true], [4.99, true], [5, false], [23.9, false], [24.5, true], [null, false], [undefined, false], [NaN, false]]) assert.equal(R.flashOn(h), v, `flashOn(${h})`);
{
  const lights = [[0, 0, 0, 1, 0, null, 13, 12], [100, 0, 0, 1, 0, null, 13, 12], [200, 0, 0, 1, 0, null, 2 | 13, 12], [300, 0, 0, 1, 0, null, 13, 12], [400, 0, 0, 1, 0, null, 13, 12]];
  const E = (el, ea, c, w, ow = 0) => ({ el, ea, c, w, ow });
  const edges = [E(0, 0, 3, 7), E(0, 1, 2, 10), E(1, 0, 1, 20), E(1, 1, 3, 7), E(2, 0, 3, 7), E(2, 1, 3, 7), E(3, 0, 3, 6, 1), E(3, 1, 3, 7), E(4, 0, 2, 8, 1), E(4, 1, 3, 7), { el: 3, ea: 0, c: 1, w: 30, dead: 1 }];
  assert.equal(R.flashLights(edges, lights), 2);
  assert.equal(lights[0].fl, 2, '등급이 낮은(큰) 축 1이 주도로');
  assert.equal(lights[1].fl, 0, '20 m 길이 닿으면 점멸 안 함');
  assert.equal(lights[2].fl, 0, '대각선 횡단 교차로는 정상');
  assert.equal(lights[3].fl, 1, '같은 등급이면 넓은 축(일방통행 6 m는 양방향 12 m로)');
  assert.equal(lights[4].fl, 0, '일방통행 8 m 짝은 양방향 16 m(15 m 넘음)');
  // 길 중간 횡단보도 신호: 그 길 축이 진행(황색 점멸), 넓은 길은 정상
  const mid = [[0, 0, 0, 1, 0, null, 8, 8], [50, 0, 0, 1, 0, null, 8, 8]];
  const all = [...lights, ...mid], ed2 = [...edges, { el: -1, c: 3, w: 10, ms: [[30, 5, 1]] }, { el: -1, c: 3, w: 10, ms: [[30, 5, 1]] }, { el: -1, c: 2, w: 20, ms: [[40, 6, 0]] }];
  assert.equal(R.flashLights(ed2, all), 3);
  assert.equal(mid[0].fl, 2, '길 중간 신호: 길 축(1) 진행');
  assert.equal(mid[1].fl, 0, '20 m 길 중간 신호는 정상');
}
console.log('[PASS] 1. 시간, 폭, 축 규칙');

const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const chunksAt = async (X, Z, R = 3) => {
  const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), m = new Map();
  for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw); m.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
  return m;
};
async function run(la, lo, secs, hour = 12, weekday = 3) {
  const X = (lo - O.lon) * O.kx, Z = (O.lat - la) * O.kz, full = await chunksAt(X, Z);
  let cc = 1;
  const streamer = { get committedCount() { return cc; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  globalThis.__game = { env: { tod: hour < 5 ? 'night' : 'noon' }, hour, weekday };
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals; T.onTeleport(st.pos);
  const S = { frames: 0, minor: new Map(), passed: 0, stuck: 0, cycleSeen: new Set(), ped: 0, bad: 0 };
  for (let f = 0; f < secs * 10; f++) {
    T.update(0.1, st.pos, null, null);
    if (f % 10 === 0) await new Promise(r => setTimeout(r, 5));
    if (f < 50) continue;
    S.frames++;
    if (f % 5 === 0) for (const h of T.getSignalState().heads) S.cycleSeen.add(h.veh);
    for (const a of T.agents) {
      if (!a.active || !a.edge) continue;
      const e = a.edge, L = T.graph.lights[e.el];
      if (!L?.fl || !(hour < 5)) continue;
      // 부도로 쪽(축이 주도로가 아님) 차: 정지선 앞에서 선 적이 있으면 표시, 그 뒤 간선을 바꾸면 지나간 것
      if (L.fl - 1 !== e.ea) { const k = S.minor.get(a); if (a.motion[1] < 0.3 && e.L - a.motion[0] < 25) S.minor.set(a, { e, spawn: a.spawnN, t: (k?.e === e ? k.t : 0) + 0.1 }); }
    }
    for (const [a, k] of S.minor) {
      if (!a.active || a.spawnN !== k.spawn || a.edge !== k.e) {
        // A vehicle removed or spawned elsewhere did not clear the junction.
        if (a.active && a.spawnN === k.spawn && a.edge?.u === k.e.v) S.passed++;
        S.minor.delete(a);
      } else if (k.t > 60) S.stuck++;
    }
  }
  return { S, T, X, Z };
}

// 2) 대전 둔산 수요일 2시
// At 02:00 a minor-road approach can see no arrivals in the first two minutes.
// Keep the 60 s blockage limit and observe the same traffic for six minutes.
const D = await run(36.351, 127.385, 360, 2, 3);
const L = D.T.graph.lights, fl = L.filter(l => l.fl), wide = L.filter(l => !l.fl);
console.log(`[info] Dunsan 2 h: lights ${L.length}, flashing ${fl.length}, normal ${wide.length}; minor-road stops passed ${D.S.passed}, stuck > 60 s ${D.S.stuck}; head states ${[...D.S.cycleSeen].sort()}`);
assert.ok(fl.length >= 3, '점멸 교차로가 있음');
assert.ok(wide.length >= 1, '넓은 교차로는 정상 신호');
assert.ok(D.S.passed >= 1, '부도로 차가 적색 점멸에서 섰다가 지나감');
assert.equal(D.S.stuck, 0, '적색 점멸에서 60초 넘게 갇힌 차 없음');
const sig = (await import('../src/traffic/index.js')).signalPhaseState;
for (const l of fl.slice(0, 20)) for (let t = 0; t < 60; t += 1.7) {
  const a = sig(l, t, l.fl - 1, {}), b = sig(l, t, 2 - l.fl, {});
  assert.ok(a.veh === 0 && b.veh === 1 && a.ped === 0.5 && b.ped === 0.5, '주도로 진행, 부도로 정지, 보행등 꺼짐(늘)');
}
const st0 = D.T.getSignalState();
console.log('[PASS] 2. 2시 점멸: 주도로 진행, 부도로 일시정지 뒤 진행, 넓은 교차로 정상');

// 3) 12시: 점멸 없음
const N = await run(36.351, 127.385, 30, 12, 3);
const nl = N.T.graph.lights.filter(l => l.fl);
let cyc = 0;
for (const l of N.T.graph.lights.slice(0, 30)) { const s = new Set(); for (let t = 0; t < 60; t += 1) s.add(sig(l, t, 0, {}).veh); if (s.size > 1) cyc++; }
assert.ok(cyc >= 1, '낮에는 신호가 돈다');
console.log(`[PASS] 3. 12시 정상 주기 (cycling ${cyc}, fl tags left ${nl.length})`);

// 4) 문자열: 등 색, 자율주행, 보행자
const src = fs.readFileSync('src/traffic/index.js', 'utf8'), ap = fs.readFileSync('public/traffic-ext/autopilot.js', 'utf8');
assert.match(src, /simTime % 1 < 0\.5 \? ph\.veh \? 1 : 0\.5 : 2/, '점멸 등 색 0.5초 켜짐(황, 적), 꺼짐(2)');
assert.match(TM.lensFrag[1], /\*\(1\.-step\(1\.5,r\)\)/, '렌즈 셰이더: r 2는 모두 꺼짐');
assert.match(src, /return !L \|\| nightFlash && L\.fl \|\|/, '점멸 중 보행자는 신호 없는 건널목처럼');
assert.match(ap, /const fl = s === 1 && X\.flash\?\.\(Lt\);/, '자율주행 적색 점멸 일시정지');
console.log('[PASS] 4. 등 색, 보행자, 자율주행');
console.log('[PASS] night-flash');
process.exit(0);
