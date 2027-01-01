// 서울대입구 북쪽 교차로(두 간선이 엇갈려 노드 여럿으로 그려진 곳)에서 차들이 서로 양보하며 멈추지 않는지 본다. node tests/traffic-box-yield.mjs
// 정지선에 선 차(적색, 출구 막힘)에게 교차로 안의 차가 먼저 가라고 기다리고, 그 차는 교차로가 비기를 기다려 100초까지 멈췄다.
// 게임과 같은 교통 그래프(src/lazy-entry.js: 터널, 끊긴 길, 동네 길, 회전 길)를 쓴다. 옆길을 뺀 그래프는 traffic-snu.mjs가 본다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createTrafficManager, setFleetSpecs } from '../src/traffic/index.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { CHUNK_SIZE } from '../src/chunk-format.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const json = f => JSON.parse(fs.readFileSync('public/' + f, 'utf8')), bin = f => { const b = fs.readFileSync('public/' + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const meta = json('data/traffic-meta.json'), world = json('data/world-static.json'), base = json('chunks/manifest.json'), tunnels = json('data/tunnel-roads.json');
const extra = ['road-links', 'side-roads', 'turn-links'].map(n => json(`data/${n}.json`));
const manifest = { ...base, mapRoads: base.mapRoads.concat(tunnels, ...extra.map(q => q.roads)), mapOW: base.mapOW + '0'.repeat(tunnels.length) + extra.map(q => q.ow).join('') };
// 실제 청크 도로의 차도(1)와 보도(2). 차로 자리와 연석이 여기서 나온다(traffic-snu.mjs와 같은 판정)
const X = -2185, Z = 9373, CELL = 20, grid = new Map();
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
const chunkOf = await createRealChunkReader(), tx = Math.floor(X / CHUNK_SIZE), tz = Math.floor(Z / CHUNK_SIZE);
for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const r of chunkOf(tx + i, tz + j)?.roads || []) if (!r.bridge && r.c <= 5) for (let k = 1; k < r.pts.length; k++) {
  const [ax, az] = r.pts[k - 1], [bx, bz] = r.pts[k], hw = r.w * .5, sw = r.sidewalkRuns?.length ? 4 : 0, pad = hw + sw;
  for (let gx = Math.floor((Math.min(ax, bx) - pad) / CELL); gx <= Math.floor((Math.max(ax, bx) + pad) / CELL); gx++)
    for (let gz = Math.floor((Math.min(az, bz) - pad) / CELL); gz <= Math.floor((Math.max(az, bz) + pad) / CELL); gz++) { const q = gx * 100003 + gz; if (!grid.has(q)) grid.set(q, []); grid.get(q).push([ax, az, bx, bz, hw, sw]); }
}
const kindAt = (x, z) => {
  let walk = 0;
  for (const [ax, az, bx, bz, hw, sw] of grid.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL)) || []) {
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d <= hw) return 1;
    if (d <= hw + sw) walk = 2;
  }
  return walk;
};
const files = { 'traffic-pack.fmb': 'models/traffic-pack.fmb', 'seoul-signal.glb': 'models/seoul-signal.glb', 'seoul-signals.bin': 'data/seoul-signals.bin' }, realFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url), k = Object.keys(files).find(n => s.includes(n));
  return k ? { ok: true, arrayBuffer: async () => bin(files[k]) } : s.includes('traffic-meta.json') ? { ok: true, json: async () => meta } : { ok: false, status: 404 };
};
try {
  setTrafficMeta(meta); setFleetSpecs(world.fleetSpecs);
  await loadTrafficPack('models/traffic-pack.fmb');
  globalThis.__game = { env: { tod: 'noon' } };
  const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  const coll = { hasRoad: () => true, roadAt: (x, z) => kindAt(x, z) ? 0 : -Infinity, sidewalkAt: (x, z) => kindAt(x, z) === 2 ? .16 : -Infinity, kindAt, push: () => null };
  const traffic = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: world.busLines });
  await traffic.readySignals;
  st.pos.set(X + 30, 0, Z + 5); traffic.onTeleport(st.pos);
  const npc = { active: [], crowd: [] };
  for (let k = 0; k < 60; k++) traffic.update(1 / 30, st.pos, null, npc);
  // 간선 번호는 지도를 다시 만들면 바뀌므로 양 끝 자리로 찾는다
  const { edges, lights } = traffic.graph, near = (e, i, x, z) => Math.hypot(e.pts.at(i) - x, e.pts.at(i + 1) - z) < 6;
  const find = (x0, z0, x1, z1) => { const e = edges.find(q => !q.ys && near(q, 0, x0, z0) && near(q, -2, x1, z1)); assert.ok(e, `road ${[x0, z0, x1, z1]}`); return e; };
  const west = find(-2300, 9349, -2210, 9366), mid = find(-2210, 9366, -2191, 9372), east = find(-2191, 9372, -2176, 9378);
  const south = find(-2091, 9221, -2191, 9372), north = find(-2191, 9372, -2216, 9414), on = find(-2216, 9414, -2227, 9453);
  const light = west.el; assert.ok(light >= 0 && mid.el === light && south.el === light);
  // 2026-12-24에 멈춘 채 발견된 네 대의 자리: [간선, 다음 간선, 거리, 차로, 교차로에 들어선 시각]
  const now = traffic.getSignalState().simTime, stuck = [[south, north, 178.9, 2, -20], [mid, east, 7, 1, -11], [west, mid, 89.6, 1, -39], [north, on, 4.6, 2, -23]];
  const cars = traffic.agents.filter(a => a.kind === 'sedan' && !a.off).slice(0, stuck.length), out = [];
  assert.equal(cars.length, stuck.length);
  stuck.forEach(([e, n, s, lane, bt], i) => {
    const a = cars[i], m = a.motion;
    Object.assign(a, { active: true, edge: e, nf: e, nx: n, n2: null, n2e: null, rc: e, lane, turn: 0, pt: 0, bx: light, bxE: i === 1 ? west : i === 3 ? south : e, bt: now + bt, lo: NaN, cv: null, hl: null, swT: 0, stuckT: 0, blockT: 0, respawn: 0, blockRecycle: 0 });
    m[0] = s; m[1] = m[2] = 0; m[3] = 9;
  });
  const spawned = cars.map(a => a.spawnN);
  let t = 0;
  for (; t < 40 && out.filter(Boolean).length < cars.length; t += 1 / 30) {
    for (const a of traffic.agents) if (!cars.includes(a)) a.active = false; // 이 네 대만
    traffic.update(1 / 30, st.pos, null, npc);
    cars.forEach((a, i) => {
      assert.equal(a.spawnN, spawned[i], 'a jammed car must drive away, not vanish');
      if (out[i] == null && Math.hypot(a.motion[4] - lights[light][0], a.motion[6] - lights[light][1]) > 45) out[i] = +t.toFixed(1);
    });
  }
  console.log('traffic-box-yield: left after s', out, cars.map(a => [a.edge?.id, +a.motion[0].toFixed(1), a._who]).join(' | '));
  // 북쪽으로 이미 빠져나온 차는 신호와 상관없이 바로 가고, 나머지는 신호 한 주기(42 s) 안에 모두 나간다
  assert.ok(out[3] < 20, `the car that has left the junction waits for one held at its line (${out[3]})`);
  assert.equal(out.filter(q => q != null).length, cars.length);
} finally { globalThis.fetch = realFetch; }
console.log('[PASS] traffic-box-yield');
