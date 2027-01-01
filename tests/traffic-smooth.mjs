// 거리 교통 움직임 점검: 차가 바보같이 움직이지 않는다.
// 1) 교통 그래프가 이어져 있다(끊긴 조각 위에서 제자리 유턴을 되풀이하지 않는다).
// 2) 서울 세 곳에서 60초씩 30 Hz로 돌리며 프레임마다 본다: 로켓 출발(발진 가속도 상한), 옆으로 건너뜀, 차체가 한 프레임에 홱 도는 일, 제자리 왕복.
// 3) 막다른 길(이은 선 없이 지도 도로선만 쓴 그래프의 신림)에서는 유턴을 곡선으로 돈다.
// 2026-12-17 고치기 전 값(같은 측정, 서울 6곳 3분): 제자리 유턴 298회, 옆으로 건너뜀 987회, 한 프레임 11도 넘는 회전 836회, 시속 47 km까지 0.5초.
// Usage: node tests/traffic-smooth.mjs (TS_DEBUG=1 prints each event)
// TRAFFIC_BENCH=1 reports update times and a replay fingerprint without timing the checks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { createTrafficManager, buildRoadGraph, setFleetSpecs } from '../src/traffic/index.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack as loadFleetTrafficPack } from '../src/fleet/models.js';
import { CHUNK_SIZE } from '../src/chunk-format.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const read = f => fs.readFileSync(f), json = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const trafficMeta = json('public/data/traffic-meta.json'), worldStatic = json('public/data/world-static.json');
const base = json('public/chunks/manifest.json'), tunnels = json('public/data/tunnel-roads.json'), links = json('public/data/road-links.json');
// 게임과 같은 그래프(src/lazy-entry.js): 지도 도로선 + 터널 차로 + 끊긴 길을 잇는 선
const linked = { ...base, mapRoads: base.mapRoads.concat(tunnels, links.roads), mapOW: base.mapOW + '0'.repeat(tunnels.length) + links.ow };
const DEBUG = !!process.env.TS_DEBUG;

// 1) 이은 선 데이터가 지금 청크와 지도 도로선에서 만든 것과 같고, 그래프가 한 덩어리다.
execFileSync(process.execPath, ['scripts/link-map-road-gaps.mjs', '--check'], { stdio: 'inherit' });
assert.equal(links.ow.length, links.roads.length, 'road-links.json: one one-way flag per link');
assert.ok(links.roads.every(r => r[0] <= 2 && r.length >= 6 && r[1] % 1 !== .25), 'road-links.json: class 0..2 lines, no tunnel width marker');
execFileSync(process.execPath, ['scripts/build-side-roads.mjs', '--check'], { stdio: 'inherit' }); execFileSync(process.execPath, ['scripts/build-turn-links.mjs', '--check'], { stdio: 'inherit' }); // 동네 간선(c3)은 청크나 지도 도로선을 다시 만들면 다시 돌린다
setTrafficMeta(trafficMeta);
const connectivity = man => {
  const { nodes, edges } = buildRoadGraph(man.mapRoads, man.places, man.zones, man.mapOW, man.mapW);
  const par = nodes.map((_, i) => i), find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  for (const e of edges) { const a = find(e.u), b = find(e.v); if (a !== b) par[a] = b; }
  const len = new Map(); let total = 0, dead = 0;
  for (const e of edges) { const r = find(e.u); len.set(r, (len.get(r) || 0) + e.L); total += e.L; if (!nodes[e.v][3].some(id => edges[id].v !== e.u)) dead++; }
  return { edges: edges.length, parts: len.size, largest: Math.max(...len.values()) / total, dead };
};
const before = connectivity(base), after = connectivity(linked);
console.log(`[traffic-smooth] graph: map roads alone ${before.parts} parts, largest ${(before.largest * 100).toFixed(1)}%, ${before.dead} dead-end approaches; with tunnels and links ${after.parts} parts, largest ${(after.largest * 100).toFixed(1)}%, ${after.dead} dead-end approaches`);
assert.ok(after.largest >= 0.98, `the largest connected part holds ${(after.largest * 100).toFixed(1)}% of the road length (run node scripts/link-map-road-gaps.mjs)`);
assert.ok(after.dead <= 800, `${after.dead} dead-end approaches in the linked graph`);

// 실제 Near 청크 도로로 차도와 보도를 판정한다(traffic-drive와 같은 방식).
const CELL = 20;
let grid = new Map(), segs = [];
const chunkOf = await createRealChunkReader();
function loadSpot(x, z) {
  grid = new Map(); segs = [];
  const tx0 = Math.floor(x / CHUNK_SIZE), tz0 = Math.floor(z / CHUNK_SIZE);
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const c = chunkOf(tx0 + dx, tz0 + dz);
    if (c) for (const r of c.roads) if (r.c <= 5) for (let i = 1; i < r.pts.length; i++) {
      const sg = [r.pts[i - 1][0], r.pts[i - 1][1], r.pts[i][0], r.pts[i][1], r.w * 0.5, r.bridge ? 0 : r.sidewalkRuns?.length ? 4 : 0, !!r.bridge], pad = sg[4] + sg[5];
      const k0 = segs.push(sg) - 1;
      for (let gx = Math.floor((Math.min(sg[0], sg[2]) - pad) / CELL); gx <= Math.floor((Math.max(sg[0], sg[2]) + pad) / CELL); gx++)
        for (let gz = Math.floor((Math.min(sg[1], sg[3]) - pad) / CELL); gz <= Math.floor((Math.max(sg[1], sg[3]) + pad) / CELL); gz++) {
          const k = gx * 100003 + gz; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(k0);
        }
    }
  }
}
function classify(x, z, br) {
  const a = grid.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL));
  let walk = false;
  if (a) for (const k of a) {
    const [ax, az, bx, bz, hw, sw, b] = segs[k], dx = bx - ax, dz = bz - az;
    if (b ? !br : br === 2) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d <= hw) return 1;
    if (d <= hw + sw) walk = true;
  }
  return walk ? 2 : 0;
}
const coll = { hasRoad: () => true, roadAt: (x, z) => (classify(x, z) ? 0 : -Infinity), sidewalkAt: (x, z) => (classify(x, z) === 2 ? 0.16 : -Infinity), kindAt: classify, push: () => null };

const fmb = read('public/models/traffic-pack.fmb'), glb = read('public/models/seoul-signal.glb'), sig = read('public/data/seoul-signals.bin');
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.includes('traffic-pack.fmb')) return { ok: true, arrayBuffer: async () => ab(fmb) };
  if (s.includes('seoul-signal.glb')) return { ok: true, arrayBuffer: async () => ab(glb) };
  if (s.includes('seoul-signals.bin')) return { ok: true, arrayBuffer: async () => ab(sig) };
  if (s.includes('traffic-meta.json')) return { ok: true, json: async () => trafficMeta };
  return { ok: false, status: 404 };
};

const DT = 1 / 30, SECS = 60, WARM = 150;
// 한 곳을 돌리며 플레이어 300 m 안의 차를 프레임마다 앞 프레임과 견준다.
function drive(traffic, st, name, [x, z]) {
  st.pos.set(x, 0, z); loadSpot(x, z); traffic.onTeleport?.(st.pos);
  const replay = process.env.TRAFFIC_BENCH ? createHash('sha256') : null;
  const times = [];
  let activeFrames = 0;
  const npc = { active: [], crowd: [] }, S = { name, carFrames: 0, launch: 0, maxAcc: 0, jump: 0, spin: 0, uturn: 0, uturnRough: 0 };
  const log = (k, a, s) => { if (DEBUG) console.log(k, name, a.kind, s); };
  for (let k = 0; k < SECS * 30; k++) {
    const start = replay && performance.now();
    traffic.update(DT, st.pos, null, npc);
    if (replay && k >= WARM) times.push(performance.now() - start);
    for (const a of traffic.agents) {
      const p = a._ts, m = a.motion;
      if (replay && a.active) {
        replay.update(k + '/' + a.order + '/' + a.edge?.id + '/' + a.lane + '/').update(m);
        activeFrames++;
      }
      if (!a.active || !a.edge) { a._ts = null; continue; }
      if (!p || p.n !== a.spawnN) { a._ts = { n: a.spawnN, x: m[4], z: m[6], v: m[1], yaw: m[9], e: a.edge, turning: 0 }; continue; }
      if (k > WARM && (m[4] - x) ** 2 + (m[6] - z) ** 2 < 90000) {
        S.carFrames++;
        const acc = (m[1] - p.v) / DT, step = Math.hypot(m[4] - p.x, m[6] - p.z);
        let dy = m[9] - p.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        if (acc > S.maxAcc) S.maxAcc = acc;
        // 발진 가속도 상한은 추격 순찰차의 6 m/s²가 가장 크다. 그 위는 속도가 건너뛴 것이다.
        if (acc > 6.5) { S.launch++; log('LAUNCH', a, `a=${acc.toFixed(1)} v=${m[1].toFixed(1)} e=${a.edge.id}`); }
        // 달린 거리보다 0.6 m 넘게 움직였으면 건너뛴 것(옆 차로, 다른 길로 순간 이동)
        const jumped = step > Math.max(m[1], p.v) * DT + 0.6, spun = Math.abs(dy) > 0.2;
        if (jumped) { S.jump++; log('JUMP', a, `step=${step.toFixed(2)} v=${m[1].toFixed(1)} e=${p.e.id}->${a.edge.id} s=${m[0].toFixed(1)}`); }
        // 차체 방향이 한 프레임(1/30초)에 11도 넘게 돌았다
        if (spun) { S.spin++; log('SPIN', a, `dyaw=${(dy * 57.3).toFixed(0)} v=${m[1].toFixed(1)} e=${p.e.id}->${a.edge.id} s=${m[0].toFixed(1)}`); }
        if (a.edge !== p.e && a.edge.u === p.e.v && a.edge.v === p.e.u) { S.uturn++; p.turning = 45; }
        // 유턴 곡선을 도는 1.5초 동안 건너뛰거나 홱 돌면 거친 유턴
        if (p.turning > 0) { p.turning--; if (jumped || spun) S.uturnRough++; }
      }
      p.x = m[4]; p.z = m[6]; p.v = m[1]; p.yaw = m[9]; p.e = a.edge;
    }
  }
  if (replay) {
    times.sort((a, b) => a - b);
    console.log('[traffic-bench]', JSON.stringify({
      name, activeFrames, digest: replay.digest('hex'), samples: times.length,
      mean: times.reduce((sum, ms) => sum + ms, 0) / times.length,
      median: times[Math.floor(times.length * .5)], p95: times[Math.floor(times.length * .95)],
    }));
  }
  S.cars = +(S.carFrames / (SECS * 30 - WARM)).toFixed(1); S.maxAcc = +S.maxAcc.toFixed(2);
  delete S.carFrames;
  console.log(`[traffic-smooth] ${JSON.stringify(S)}`);
  return S;
}

try {
  setFleetSpecs(worldStatic.fleetSpecs);
  await loadFleetTrafficPack('models/traffic-pack.fmb');
  globalThis.__game = { env: { tod: 'noon' } };
  const place = n => { const p = base.places.find(q => q.name === n); assert.ok(p, `place ${n}`); return [p.x, p.z]; };
  const make = async manifest => {
    const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
    const traffic = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: worldStatic.busLines });
    await traffic.readySignals;
    return { traffic, st };
  };

  // 2) 게임과 같은 그래프
  const game = await make(linked);
  const rows = ['서울대입구', '신림', '광화문'].map(n => drive(game.traffic, game.st, n, place(n)));
  game.traffic.dispose();
  for (const r of rows) {
    assert.ok(r.cars >= 15, `${r.name}: too few cars near the player (${r.cars})`);
    assert.equal(r.launch, 0, `${r.name}: ${r.launch} frames above the launch acceleration cap (max ${r.maxAcc} m/s²)`);
    // 고친 뒤 60초에 한 곳당 건너뜀 0~8회, 급회전 0~12회(교차로 안 곡선 끝). 고치기 전 같은 측정은 55~120회, 30~100회였다.
    assert.ok(r.jump <= 12, `${r.name}: ${r.jump} sideways jumps in ${SECS} s`);
    assert.ok(r.spin <= 30, `${r.name}: ${r.spin} body spins above 11 degrees a frame in ${SECS} s`);
    // 신림은 고치기 전 3분에 283회(60초에 약 90회) 제자리 유턴했다.
    assert.ok(r.uturn <= 3, `${r.name}: ${r.uturn} turn-backs onto the reverse edge in ${SECS} s`);
  }

  // 3) 막다른 길 유턴: 지도 도로선만 쓴 그래프의 신림은 끊긴 조각이 많아 유턴이 자주 나온다. 곡선으로 돌고 건너뛰지 않는다.
  const stub = await make(base);
  const u = drive(stub.traffic, stub.st, '신림 (map roads alone)', place('신림'));
  stub.traffic.dispose();
  assert.ok(u.uturn >= 5, `expected dead-end turns on the unlinked graph, saw ${u.uturn}`);
  assert.equal(u.uturnRough, 0, `${u.uturnRough} dead-end turns jumped or spun instead of following the U curve`);
  assert.equal(u.launch, 0, `unlinked graph: ${u.launch} frames above the launch acceleration cap`);
  console.log(`[PASS] traffic-smooth: linked graph ${(after.largest * 100).toFixed(1)}% in one part (was ${(before.largest * 100).toFixed(1)}%), ${rows.map(r => `${r.name} ${r.jump} jumps, ${r.spin} spins, ${r.uturn} turn-backs, max ${r.maxAcc} m/s²`).join('; ')}; ${u.uturn} smooth dead-end U-turns`);
} finally {
  globalThis.fetch = origFetch;
  delete globalThis.__game;
}
process.exit(0);
