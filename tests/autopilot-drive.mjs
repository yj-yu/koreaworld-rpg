import { copyEdge } from '../src/traffic/edge.js';
import { stepCar as stepOnRoad } from './helpers/autopilot-car.mjs';
import { sampled } from './helpers/coverage.mjs';
// 자동 주행(Z) 점검: 플레이어 차가 실제 청크 차도 안에서, 차로 가운데로, 신호를 지키고, 다른 차와 겹치지 않고 목적지까지 간다.
// Usage: node tests/autopilot-drive.mjs   (AP_ALL=1 10곳, AP_ONLY=이름(쉼표로 여러 곳), AP_DEBUG=1 자세히, AP_HB=1 급제동 위치, AP_PATH=1 경로)
// 차량 물리는 src/fleet/index.js updateGroundVehicle의 지상 주행 식을 그대로 옮겨 쓴다(경사,건물 충돌 제외).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createAutopilot, alleyStop, followingBrake, throughClosing, steeringLimit, turnClearance } from '../public/traffic-ext/autopilot.js';
import { signalPhaseState, signalFlash, SIGNAL_FLAG, SIGNAL_VEH, createTrafficManager } from '../src/traffic/index.js';
import { bikePose, bikeObstacles } from '../public/traffic-ext/cyclists.js';
import { drivingBody, touch } from '../public/traffic-ext/street-contact.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack as loadFleetTrafficPack } from '../src/fleet/models.js';
import { setFleetSpecs, FleetSpecs } from '../src/fleet/specs.js';
import { CHUNK_SIZE } from '../src/chunk-format.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
// 골목 길은 한 걸음에 1 ms씩 나눠 짓는다. 실제 시계로 재면 컴퓨터 빠르기마다 길이 이어지는 때가 달라 같은 코드의 주행이 다르게 끝났다.
// 읽을 때마다 0.02 ms씩 가는 시계를 쓴다. 0.0005~0.08 ms 어느 값이든 통과한다.
let clock = 1e6; performance.now = () => clock += .02;

// 골목에서 세 번에 나눠 돌 때 보통 제동과 장애물 앞 긴급제동을 구분한다.
for (const dt of [1/60, 1/30, .1]) {
  const v = 2.2, brake = 16;
  const { distance, pedal } = alleyStop(v, dt, brake, false);
  const decel = brake * 1.4 * pedal;
  assert.ok(decel > 0 && decel <= 4);
  assert.ok(distance >= v * dt + v * v / (2 * decel) - 1e-6);
  assert.equal(alleyStop(v, dt, brake, true).pedal, 1);
  assert.equal(alleyStop(-v, dt, brake, true).pedal, 0);
}

// 직진 녹색이 1초 남았을 때 4m 앞에서 제동한다. 감속 도중 저속 출발로 오인하면 신호 전환 순간 다시 급제동한다.
{
  const L = [0, 0, 1, 0, 0, 0, SIGNAL_FLAG.LEFT_ARROW];
  const at = t => ({ sig: (light, axis, ahead) => signalPhaseState(light, t + ahead, axis, {}).veh });
  assert.equal(throughClosing(at(13.5), L, 0, 4, 3.2), true);
  assert.equal(throughClosing(at(13.933), L, 0, 2.64, 2.98, true), true, '같은 신호에서 감속 유지');
  assert.equal(throughClosing(at(13.933), L, 0, 2.64, 2.98), false, '저속 출발 허용');
  assert.equal(throughClosing(at(13.933), L, 0, 1, 2.98, true), false, '전환 전에 정지선을 넘으면 진행');
}

// 신촌에서 앞차가 차로에 들어온 순간. 앞차가 즉시 8 m/s²로 제동한다고 가정한다.
{
  const speed = 14.1, ahead = 2.81, gap = 28.084;
  const brake = followingBrake(-8, speed, ahead, gap);
  assert.ok(brake >= -5 && brake < 0, '신촌 합류 시 불필요한 급제동');
  assert.ok(speed ** 2 / (-2 * brake) + .75 <= gap + ahead ** 2 / 16, '앞차 급정지 시 차간 여유');
  assert.equal(followingBrake(-8, speed, ahead, 8), -8, '짧은 차간 거리에서 긴급 제동 유지');
  assert.equal(followingBrake(-8, speed, 0, gap), -8, '정차 차량 제동 유지');
  assert.equal(followingBrake(-8, speed, -3, gap), -8, '맞은편 차량 제동 유지');
  assert.equal(followingBrake(-2, speed, ahead, gap), -2, '완만한 제동 유지');
}

// 골목 진입 직전 짧은 연결로에서 추종점이 급변해도 조향 요구가 접지 한계를 넘지 않는다.
{
  const speed = 12.5, wheelbase = 4, lock = .52;
  const steer = steeringLimit(speed, wheelbase, lock);
  const lateral = steer * speed ** 2 / wheelbase / (1 + speed / 30);
  assert.ok(lateral > 0 && lateral <= 6.8 + 1e-6, '연결로 조향 한계');
  assert.equal(steeringLimit(3, wheelbase, lock), lock, '저속 회전 조향각 유지');
}

const trafficMeta = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8'));
const worldStatic = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const files = { 'traffic-pack.fmb': 'public/models/traffic-pack.fmb', 'seoul-signal.glb': 'public/models/seoul-signal.glb', 'seoul-signals.bin': 'public/data/seoul-signals.bin' };

// 실제 Near 청크 도로(traffic-drive와 같은 판정): 1 차도, 2 보도, 0 그 밖
const CELL = 20, loaded = new Set();
const grid = new Map(), segs = [];
const chunkOf = await createRealChunkReader();
// 두 차체(방향 있는 직사각형)가 겹치나: 분리축 4개(각 차의 앞,옆 방향)로 본다. 길이,폭은 겹침 여유를 뺀 값.
function obbHit(dx, dz, ax, az, al, aw, bx, bz, bl, bw) {
  for (const [ux, uz] of [[ax, az], [az, -ax], [bx, bz], [bz, -bx]]) {
    const ra = Math.abs(ax * ux + az * uz) * al / 2 + Math.abs(az * ux - ax * uz) * aw / 2, rb = Math.abs(bx * ux + bz * uz) * bl / 2 + Math.abs(bz * ux - bx * uz) * bw / 2;
    if (Math.abs(dx * ux + dz * uz) >= ra + rb) return false;
  }
  return true;
}
function loadAround(x, z) {
  const tx0 = Math.floor(x / CHUNK_SIZE), tz0 = Math.floor(z / CHUNK_SIZE);
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const key = (tx0 + dx) + ',' + (tz0 + dz);
    if (loaded.has(key)) continue;
    loaded.add(key);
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
function classify(x, z) {
  const a = grid.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL));
  let walk = false;
  if (a) for (const k of a) {
    const [ax, az, bx, bz, hw, sw] = segs[k], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d <= hw) return 1;
    if (d <= hw + sw) walk = true;
  }
  return walk ? 2 : 0;
}
const coll = { hasRoad: () => true, roadAt: (x, z) => (classify(x, z) ? 0 : -Infinity), sidewalkAt: (x, z) => (classify(x, z) === 2 ? 0.16 : -Infinity), kindAt: classify, push(p, r) {
  // 시험용 고정 장애물(고가 기둥 같은 둥근 기둥): 겹치면 밀어내고 법선을 준다(게임 coll.push와 같은 꼴)
  let hit = null;
  for (const q of piers) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d < r + q.r) { const k = (r + q.r + 0.01) / (d || 1); p.x = q.x + dx * k; p.z = q.z + dz * k; hit = { nx: dx / (d || 1), nz: dz / (d || 1) }; } }
  return hit;
} };
const piers = [];

const origFetch = globalThis.fetch;
globalThis.dispatchEvent ??= () => true;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.startsWith('file:') && s.includes('/data/hd/')) { const f = new URL(s.split('?')[0]); if (!fs.existsSync(f)) return { ok: false, status: 404 }; const b = fs.readFileSync(f); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => ab(b) }; } // 정밀도로지도 차로 중심(게임과 같이)
  for (const k in files) if (s.includes(k)) { const b = fs.readFileSync(files[k]); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.includes('traffic-meta.json')) return { ok: true, json: async () => trafficMeta };
  if (s.includes('bus-lane-roads.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync(new URL('../public/data/bus-lane-roads.json', import.meta.url), 'utf8')) };
  return { ok: false, status: 404 };
};

const stepCar = (c, spec, dt) => stepOnRoad(c, spec, dt, coll);

if (process.env.NO_HDLN) globalThis.__noHdLn = 1;
try {
  setTrafficMeta(trafficMeta);
  setFleetSpecs(worldStatic.fleetSpecs);
  // 광화문 정지 SUV. 진입 100초 시점의 실제 위치와 차종으로
  // 투영상 겹침과 물리적으로 지나갈 수 없는 근접 상태를 구분한다.
  {
    const a = FleetSpecs.sedan_c, b = FleetSpecs.suv_mid;
    const gap = (dx,dz) => turnClearance(-.59, 2.2, dx, dz, a.length/2, a.width/2, b.length/2, b.width/2);
    const away = gap(-85.48 - (-77.19), -964.46 - (-969.15));
    assert.ok(away > 2.2 && away <= 2.7, '정지 차량을 향하지 않을 때 서행 여유');
    assert.ok(gap(6,0) < 1 && gap(0,6) === gap(6,0), '차체 모서리까지의 간격 보존');
    assert.equal(gap(4,0), -.59, '차체가 붙어 있을 때 재출발 금지');
  }
  await loadFleetTrafficPack('models/traffic-pack.fmb');
  globalThis.__game = { env: { tod: 'noon' } };
  const place = n => { const p = manifest.places.find(q => q.name === n); assert.ok(p, `place ${n}`); return [p.x, p.z]; };
  const st = { pos: new THREE.Vector3(), mode: 'drive', yaw: 0, vy: 0, onGround: true, car: null };
  // 골목 경로용: 실제 Near 청크의 그려진 도로선(고가 제외, 시험에서는 고가 간선을 따로 만들지 않는다)
  const wayCache = new Map();
  const streamer = { *roadWaysAround(x, z, r) {
    for (let tz = Math.floor((z - r) / CHUNK_SIZE); tz <= Math.floor((z + r) / CHUNK_SIZE); tz++) for (let tx = Math.floor((x - r) / CHUNK_SIZE); tx <= Math.floor((x + r) / CHUNK_SIZE); tx++) {
      const k = tx + ',' + tz; let l = wayCache.get(k);
      if (!l) wayCache.set(k, l = (chunkOf(tx, tz)?.roads || []).filter(w => !w.ys));
      yield* l;
    }
  } };
  const scene = new THREE.Scene();
  const traffic = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: worldStatic.busLines });
  await traffic.readySignals;
  const G = traffic.graph;
  const spec = FleetSpecs.sedan_c;
  // 출발지 이름, 목적지 방향(m). PR과 야간은 큰길과 골목 진입,출발, 기본 6곳, AP_ALL=1이면 10곳.
  // 다섯째 값 'in'은 목적지가 골목 안(큰길에서 50 m 넘게), 'out'은 골목 안에서 출발.
  const all = [['강남역', [4377, 7606], 1200, 1500], ['신촌', 1300, -700], ['종로3가', 1800, 300], ['광화문', -900, 1700], ['골목 도착', [4377, 7606], 900, 700, 'in'], ['골목 출발', 'place:신촌', 900, -400, 'out'],
    ['서울대입구', 1400, -900], ['여의도', 1500, 900], ['잠실', -1600, 600], ['사당', -1200, -1100]]
    .map(t => t.length === 3 ? [t[0], place(t[0]), t[1], t[2]] : typeof t[1] === 'string' ? [t[0], place(t[1].slice(6)), ...t.slice(2)] : t);
  const only = process.env.AP_ONLY?.split(',');
  const sample = !only && !process.env.AP_ALL && sampled;
  const trips = all.filter((t, i) => only ? only.includes(t[0]) :
    sample ? i === 0 || t[4] === 'in' || t[4] === 'out' : process.env.AP_ALL || i < 6);
  if (sample) assert.equal(trips.length, 3, 'main road and both alley directions');
  // 큰길(교통 그래프 c0..2)에서 minD..minD+80 m 떨어진 골목(c3,c4) 꼭짓점 중 (cx, cz)에 가장 가까운 것: [x, z, 방향x, 방향z]
  const alleyPoint = (cx, cz, minD) => {
    const X = traffic.apm.X, C = [];
    for (const w of streamer.roadWaysAround(cx, cz, 400)) if (w.c >= 3 && w.c <= 4 && w.w >= 3.5) for (let i = 1; i + 1 < w.pts.length; i++) {
      const [x, z] = w.pts[i]; let md = Infinity;
      X.edgesNear(x, z, id => { const e = G.edges[id]; if (e.ys || e.dead || e.c > 2) return; for (let j = 0; j + 3 < e.pts.length; j += 2) { const ax = e.pts[j], az = e.pts[j + 1], dx = e.pts[j + 2] - ax, dz = e.pts[j + 3] - az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)); md = Math.min(md, Math.hypot(x - ax - dx * t, z - az - dz * t)); } }, 1);
      if (md >= minD && md < minD + 80) { const [nx, nz] = w.pts[i + 1], l = Math.hypot(nx - x, nz - z) || 1; C.push([Math.hypot(x - cx, z - cz), x, z, (nx - x) / l, (nz - z) / l]); }
    }
    C.sort((a, b) => a[0] - b[0]);
    return C[0] ? C[0].slice(1) : null;
  };
  const rows = [];
  for (const [name, [x0, z0], ddx, ddz, mode] of trips) {
    // 출발,도착 간선은 큰 도로망(3000개 넘는 간선에 닿는 조각)에서 고른다. 교통 그래프는 큰길만 있어 동떨어진 짧은 도로 조각이 있다.
    if (!traffic.apm) { st.car = { id: 'sedan_c', pos: new THREE.Vector3(x0, 0, z0), yaw: 0, speed: 0 }; traffic.update(1 / 30, st.pos, st.car.pos, { active: [], crowd: [] }); await new Promise(r => setTimeout(r, 50)); }
    if (name === '강남역') {
      // 급각 분기에서 정차한 세단을 맞은편 SUV가 관통했다. 도로 번호와
      // 신호 주기에 의존하지 않고, 연석 로딩 전에도 두 안쪽 차로를 검사한다.
      const X = traffic.apm.X, suv = FleetSpecs.suv_mid;
      const entry = G.edges.find(e => e.pts[0] === 5028 && e.pts[1] === 9065 && e.pts.at(-2) === 4957 && e.pts.at(-1) === 9090);
      const exit = G.edges.find(e => e.u === entry?.v && e.pts[2] === 4977 && e.pts[3] === 9091);
      assert.ok(entry?.ow && exit?.sep, '강남역 일방 진입로와 분리 진출로');
      const inner = (edge, s, car) => {
        const p = [], e = copyEdge(edge, { cr: edge.w / 2, cl: edge.w / 2, crA: null, clA: null });
        X.sample(e, [s], p);
        const lo = X.laneOff(e, 0, car.width, s);
        return [p[0] - p[3] * lo, p[1] + p[2] * lo, p[2], p[3], car.length, car.width];
      };
      for (let s = 2; s <= 19; s++) {
        const [ax, az, ...a] = inner(entry, entry.L - s, suv), [bx, bz, ...b] = inner(exit, s, spec);
        assert.ok(!obbHit(bx - ax, bz - az, ...a, ...b), '강남역 분기 실차 겹침 ' + s + 'm');
      }
    }
    if (name === '광화문') {
      // 실제 지도에서 연결로를 건너뛰면 맞은편 정지 차량과 겹쳐 움직이지 못했다.
      const edge = (x, z, nx, nz) => G.edges.find(e => e.pts[0] === x && e.pts[1] === z && e.pts[2] === nx && e.pts[3] === nz);
      const entry = edge(-73, -974, -83, -972), link = edge(-83, -972, -82, -961), exit = edge(-82, -961, -81, -936);
      assert.ok(entry && link && exit, '광화문 분리도로 교차로');
      const next = e => traffic.apm.nbrs(e).map(([c]) => c);
      assert.ok(next(entry).includes(link) && next(link).includes(exit), '광화문 남행 연결로 보존');
      assert.ok(!next(entry).includes(exit), '광화문 남행 연결로를 건너뛴 진입 금지');
    }
    const M = traffic.apm, big = e => { if (e._big == null) { const seen = new Set([e.id]), q = [e]; while (q.length && seen.size < 3000) { const x = q.pop(); for (const [c] of M.nbrs(x)) if (!seen.has(c.id)) { seen.add(c.id); q.push(c); } } e._big = seen.size >= 3000; } return e._big; };
    const nearBig = (x, z, minL) => { let best = null, bd = Infinity; for (const e of G.edges) { if (e.c > 2 || e.L < minL || e.ys || e.dead) continue; const d = Math.hypot(e.pts[0] - x, e.pts[1] - z); if (d < bd && d < 2000 && big(e)) { bd = d; best = e; } } return best; };
    const e0 = nearBig(x0, z0, 60), ge = nearBig(x0 + ddx, z0 + ddz, 40), gm = ge.pts.length >> 2 << 1;
    const lo = traffic.graph.laneOff ? traffic.graph.laneOff(e0, 0, 10) : 0;
    let sx = e0.pts[0] + e0.dx0 * 10 - e0.dz0 * lo, sz = e0.pts[1] + e0.dz0 * 10 + e0.dx0 * lo, syaw = Math.atan2(-e0.dx0, -e0.dz0);
    if (mode === 'out') { const a = alleyPoint(x0, z0, 40); assert.ok(a, `${name}: no alley start`); [sx, sz] = a; syaw = Math.atan2(-a[2], -a[3]); }
    const car = { id: 'sedan_c', pos: new THREE.Vector3(sx, 0, sz), yaw: syaw, speed: 0, steer: 0 };
    st.car = car; st.pos.copy(car.pos);
    loaded.clear(); grid.clear(); segs.length = 0; loadAround(sx, sz);
    traffic.onTeleport?.(st.pos);
    for (let k = 0; k < 30; k++) traffic.update(1 / 30, st.pos, car.pos, { active: [], crowd: [] });
    let gx = ge.pts[gm], gz = ge.pts[gm + 1];
    if (mode === 'in') { const a = alleyPoint(x0 + ddx, z0 + ddz, 50); assert.ok(a, `${name}: no alley goal`); [gx, gz] = a; }
    await new Promise(r => setTimeout(r, 30));
    assert.ok(traffic.autopilot(true, gx, gz), `${name}: autopilot refused`);
    const AP = traffic.apm.AP, route = AP.path.reduce((a, e) => a + e.L, 0);
    // 길 위 고정 장애물: 경로 150 m, 700 m 뒤쯤 여러 차로 간선 가운데에 기둥(반지름 0.8 m)을 세운다.
    // 한 번은 차도 안 차로 중 맨 오른쪽만 남기고 모두 막고, 한 번은 맨 오른쪽만 막는다(옆 차로로 비켜 가야 한다).
    piers.length = 0;
    if (process.env.AP_PATH) console.log(name, 'PATH', AP.path.slice(0, 14).map((e, i) => `${e.id}(${Math.round(e.L)},${Math.round(AP.off[i])},${Math.round(Math.atan2(e.dx0, e.dz0) * 57)}>${Math.round(Math.atan2(e.dx1, e.dz1) * 57)},sep${e.sep | 0},c${e.c})`).join(' '));
    if (process.env.AP_PIERS) setTimeout(() => console.log(name, 'piers', JSON.stringify(piers.map(p => [Math.round(p.x), Math.round(p.z)]))), 0);
    { const XX = traffic.apm.X; let acc = 0, want = 150, pat = process.env.AP_PAT ? +process.env.AP_PAT : trips.indexOf(trips.find(t => t[0] === name)) % 2;
      for (let i = 1; i < AP.path.length - 1 && want < 1e9; i++) {
        const e = AP.path[i], nl = XX.laneCount(e);
        const [la, lb] = traffic.apm.laneRange(e);
        if (acc > want && lb > la && e.L - AP.off[i] > 90 && !e.ys) {
          const s = AP.off[i] + 50, pierAt = (e, s, lo) => { const o = []; XX.sample(e, [s], o); return [o[0] - o[3] * lo, o[1] + o[2] * lo]; };
          const loB = XX.laneOff(e, lb, 1.9, s);
          // 차도가 좁아 차로 위치가 겹치는 곳(laneOff가 같은 값으로 모임)은 비워 둘 차로까지 막지 않게 3 m 넘게 떨어진 차로만 막는다
          for (let l = la; l <= lb; l++) if (pat ? l === lb : l < lb && Math.abs(XX.laneOff(e, l, 1.9, s) - loB) > 3) { const lo = XX.laneOff(e, l, 1.9, s); const P = pierAt(e, s, lo); piers.push({ x: P[0], z: P[1], r: 0.8 }); if (process.env.AP_PIERS) console.log(name, 'pier', e.id, l, la, lb, nl, +lo.toFixed(1), Math.round(s)); }
          want = want < 600 ? 700 : 1e9; pat ^= 1;
        }
        acc += e.L - AP.off[i];
      }
    }
    // 과속방지턱(public/traffic-ext/humps.js): 첫 길의 긴 간선 가운데에 하나를 놓고 넘는 빠르기를 본다
    let hump = null, humpV = 0;
    if (name === '강남역') {
      const e = AP.path.find((e, i) => i && i < AP.path.length - 1 && e.L - AP.off[i] > 150 && !e.ys), o = [];
      traffic.apm.X.sample(e, [e.L - 60], o); hump = [o[0], 0, o[1], Math.atan2(o[2], o[3]), 40, 0, 0];
    }
    scene.userData.speedHumpRows = (a, b) => (hump && a === Math.floor(hump[0] / 500) && b === Math.floor(hump[2] / 500) ? [hump] : []);
    let sHits = 0, inHit = false;
    let busT = 0, alT = 0, t = 0, n = 0, off = 0, walk = 0, ovl = 0, own = 0, latSum = 0, latMax = 0, lnN = 0, lcN = 0, lcE = null, lcL = -1, stradN = 0, stradT = 0, stradL = 0, centreN = 0, jerk = 0, prevSt = 0, reds = 0, crosses = 0, stopped = 0, hard = 0, prevV = 0, errs = 0, maxLatAcc = 0;
    let arrived = false, prevK = -1, prevEdge = 0, dist = 0;
    const dt = 1 / 30, T0 = traffic.getSignalState().simTime;
    // 교차 방향 차량이 모두 적색이어도 대각선 보행 신호(점멸 포함)가 끝나야 우회전한다.
    const clear = phase => traffic.apm.X.crossClear([0, 0, 1, 0, phase - T0, 0, SIGNAL_FLAG.DIAGONAL | SIGNAL_FLAG.PED_LIGHT], 1);
    assert.equal(clear(2), false, '교차 방향 직진 중');
    assert.equal(clear(20), true, '차량과 보행자 모두 적색');
    assert.equal(clear(44), false, '대각선 횡단 중');
    assert.equal(clear(50), false, '대각선 보행 신호 점멸 중');
    const ovSet = new Set();
    const why = {};
    const hb = {};
    const cap = Math.max(900, route / 2.8); // 평균 10 km/h(서울 도심 막힘 포함)까지 기다린다
    for (let k = 0; k < 30 * cap; k++) {
      if (k % 60 === 2) await new Promise(r => setImmediate(r)); // 정밀도로지도 차로 중심을 읽을 틈
      const bx = car.pos.x, bz = car.pos.z, bv = car.speed, prevRor = AP.rorK;
      try { traffic.update(dt, st.pos, car.pos, { active: [], crowd: [] }); } catch (err) { errs++; if (errs < 3) console.log(name, 'update threw', err.message); }
      // 적색 우회전 허용 순간을 본다. 강남역에서는 2초 정지만 확인하고 직진 SUV 앞에 진입했다.
      if (AP.rorK >= 0 && AP.rorK !== prevRor) {
        const e = AP.path[AP.rorK];
        if (e && AP.rorL === G.lights[e.el]) {
          const cross = signalPhaseState(AP.rorL, traffic.getSignalState().simTime, 1 - e.ea, {});
          assert.ok(cross.veh === SIGNAL_VEH.RED && !cross.ped && !signalFlash(), name + ' 적색 우회전 직전 교차 방향 신호');
        }
      }
      const pushed = Math.hypot(car.pos.x - bx, car.pos.z - bz) > 0.02 || car.speed !== bv;
      if (!traffic.autopiloting) { arrived = AP.done === 1; break; }
      const px = car.pos.x, pz = car.pos.z;
      { const ce = AP.path[AP.k]; if (ce?.ys) { const o = []; traffic.apm.X.sample(ce, [AP.s], o); car.pos.y = o[4]; } else car.pos.y = 0; } // 고가(ys) 위에서는 차 높이도 고가 높이(게임은 지면 높이를 따른다)
      if (AP.path[AP.k]?.al && Math.abs(car.speed) > 0.5) alT += dt; // 골목 길(즉석 간선)로 달린 시간
      if (process.env.AP_TRACE && k % 120 === 0) console.log(name, 'tr', Math.round(t), Math.round(car.pos.x), Math.round(car.pos.z), car.yaw.toFixed(2), car.speed.toFixed(1), AP.path[AP.k]?.id, Math.round(AP.s), AP.k, AP.path.length, JSON.stringify(AP.kt));
      { const h = stepCar(car, spec, dt); if (h && !inHit) { sHits++; if (process.env.AP_DEBUG) console.log(name, 'pierhit', Math.round(car.pos.x), Math.round(car.pos.z), AP.path[AP.k]?.id, Math.round(AP.s), car.speed.toFixed(1), JSON.stringify(AP.rv), AP.nud, AP.ov, JSON.stringify(AP.kt), JSON.stringify(car.ai), AP.sb); } inHit = !!h; } st.pos.copy(car.pos); t += dt; dist += Math.hypot(car.pos.x - px, car.pos.z - pz);
      if (k % 15 === 0) loadAround(car.pos.x, car.pos.z);
      if (hump && Math.hypot(car.pos.x - hump[0], car.pos.z - hump[2]) < 6 && Math.abs((car.pos.x - hump[0]) * Math.sin(hump[3]) + (car.pos.z - hump[2]) * Math.cos(hump[3])) < 2.5) humpV = Math.max(humpV, car.speed);
      const v = car.speed, a = (v - prevV) / dt; prevV = v;
      if (a < -6 && Math.abs(v - a * dt) > 1) { const w = AP.why, kk = pushed ? 'push' : !w || !w.length ? String(w) : w[2] === 0.6 ? 'signal' : w[2] === 0.3 ? 'dest' : w[3] ? 'lead' + (w[4] ? 'Pred' : '') + (w[3].kind ? 'P' : '') : 'other'; hb[kk] = (hb[kk] || 0) + 1; if (!pushed) hard++; if (process.env.AP_HB) console.log(name, "HB", kk, Math.round(car.pos.x), Math.round(car.pos.z), v.toFixed(1), a.toFixed(1), "e", AP.path[AP.k].id, Math.round(AP.s), "goalD", AP.goalD | 0, JSON.stringify(AP.why?.slice?.(0, 3)), JSON.stringify(car.ai), spec.accel, spec.brake, !!AP.rv); }
      const yr = car.steer * v / Math.max(3, spec.length * 0.85) / (1 + Math.abs(v) / 30);
      if (Math.abs(yr * v) > maxLatAcc) { maxLatAcc = Math.abs(yr * v); if (process.env.AP_DEBUG && maxLatAcc > 8) console.log(name, 'latacc', maxLatAcc.toFixed(1), Math.round(car.pos.x), Math.round(car.pos.z), v.toFixed(1), AP.path[AP.k]?.id, Math.round(AP.s), pushed, 'st', car.steer.toFixed(2), JSON.stringify(car.ai), 'lat', AP.lat.toFixed(1), AP.lane, JSON.stringify(AP.ov), AP.nud, AP.path.slice(Math.max(0, AP.k - 1), AP.k + 2).map(q => q.id + ':' + Math.round(q.L) + ':' + q.c), AP.k, AP.path.length, AP.tail); }
      jerk += Math.abs(car.steer - prevSt); prevSt = car.steer;
      // 서 있던 이유(신호, 도착, 앞차가 섬/막힘/움직임, 예측)별 시간
      if (Math.abs(v) < 0.3) { const w = AP.why, kk = !w || !w.length ? String(w) : w[2] === 0.6 ? 'signal' : w[2] === 0.3 ? 'dest' : w[3] ? 'lead' + (w[3].kind ? 'P' : w[3].ref.motion[1] < 0.3 ? (w[3].ref.blockT > 5 ? 'Blocked' : 'Stopped') : 'Moving') + (w[4] ? 'Pred' : '') : 'other'; why[kk] = (why[kk] || 0) + dt; stopped += dt;
        if (process.env.AP_DEBUG && stopped % 60 < dt) {
          if (process.env.AP_CHAIN && w && w[3] && w[3].ref) { const ch = []; let q = w[3].ref; for (let j = 0; j < 8 && q && q.motion; j++) { ch.push([q.kind, q.edge?.id, Math.round(q.motion[0]), q._who, +(q.blockT || 0).toFixed(0), Math.round(q.motion[4]), Math.round(q.motion[6]), q.motion[1].toFixed(1)]); q = q._who === 3 ? 'ME' : q._wr; if (q === 'ME') { ch.push('ME'); break; } } console.log(name, 'chain', JSON.stringify(ch)); }
          console.log(name, 'stuck', 'mw', AP.mwT?.toFixed(1), JSON.stringify(AP.rv), JSON.stringify(AP.kt), AP.lvT?.toFixed(1), AP.lsT?.toFixed(0), JSON.stringify(AP.ov), AP.nud, kk, w && w[3] && w[3].ref && w[3].ref.motion ? JSON.stringify([w[3].ref.kind, w[3].ref.edge?.id, Math.round(w[3].ref.motion[0]), +(w[3].ref.blockT || 0).toFixed(1), w[3].ref._who, +(w[3].ref.stuckT || 0).toFixed(1), +(w[3].ref.m2 ?? w[3].ref.motion[2]).toFixed?.(1), Math.round(w[0])]) : '', Math.round(t), Math.round(car.pos.x), Math.round(car.pos.z), 'edge', AP.path[AP.k].id, Math.round(AP.s), 'lane', AP.lane, 'lat', AP.lat.toFixed(1), 'blocked ahead', AP.sb);
        }
      }
      // 신호: 앞 범퍼가 정지선을 넘는 순간 그 방향 신호가 지금과 1초 전 모두 적색이면 위반(적색 우회전 일시정지 후 통과는 뺀다)
      {
        const e = AP.path[AP.k], X = traffic.apm.X;
        if (e && e.el >= 0 && !X.inBox(e)) {
          const d = e.L - X.stopRem(e) - AP.s - spec.length * 0.5, key = e.id;
          if (prevK === key && prevEdge > 0 && d <= 0) {
            crosses++;
            const L = G.lights[e.el], T = traffic.getSignalState().simTime;
            if (AP.rorK !== AP.k && signalPhaseState(L, T, e.ea, {}).veh === 1 && signalPhaseState(L, T - 1, e.ea, {}).veh === 1) { reds++; if (process.env.AP_DEBUG) console.log(name, 'red', e.id, Math.round(car.pos.x), Math.round(car.pos.z), v.toFixed(1)); }
          }
          prevK = key; prevEdge = d;
        } else prevK = -1;
      }
      if (k % 6) continue;
      // 차로 중심에서 벗어난 정도와 차도 이탈(교차로 노드 20m 안은 빼고)
      const e = AP.path[AP.k];
      if (!e) continue;
      const nearNode = AP.s - (AP.off[AP.k] || 0) < (AP.off[AP.k] > 0 ? 25 : 20) || e.L - AP.s < 20 || AP.goalD < 25; // 골목 입구에서 꺾어 드는 곳, 목적지에 대는 곳도 뺀다 // 간선 중간에서 들어선 곳(골목 입구)도 교차로로 본다
      const fx = -Math.sin(car.yaw), fz = -Math.cos(car.yaw);
      let bad = 0, side = 0;
      for (const [u, w] of [[0.45, 0.5], [0.45, -0.5], [-0.45, 0.5], [-0.45, -0.5]]) {
        const cx = car.pos.x + fx * spec.length * u + fz * spec.width * w, cz = car.pos.z + fz * spec.length * u - fx * spec.width * w, c = classify(cx, cz);
        if (c !== 1) bad++; if (c === 2) side++;
      }
      n++;
      if (!nearNode && Math.abs(v) > 1 && AP.lane === 0 && traffic.apm.X.laneCount(e) > 1 && traffic.apm.busOf(e) & 1) busT += 0.2; // 중앙 버스전용차로 주행(표본 0.2초마다, 막힌 길 비켜 가기 포함, 보고만 한다)
      if (bad && !nearNode) { off++; if (side) walk++; if (process.env.AP_DEBUG && off < +(process.env.AP_OFFN || 8)) console.log(name, 'off', e.id, Math.round(car.pos.x), Math.round(car.pos.z), Math.round(AP.s), Math.round(e.L), v.toFixed(1), JSON.stringify(AP.kt), JSON.stringify(AP.rv), AP.ktN, 'lane', AP.lane, 'ov', JSON.stringify(AP.ov)?.slice(0, 80), 'nud', AP.nud, 'pk', AP.pkE?.id, 'lat', AP.lat?.toFixed(2), 'LO0', traffic.apm.X.laneOff(e, 0, spec.width, AP.s).toFixed(2), 'LO1', traffic.apm.X.laneOff(e, 1, spec.width, AP.s).toFixed(2), 'n', traffic.apm.X.laneCount(e)); }
      if (!nearNode && Math.abs(v) > 2) {
        const dev = Math.abs(AP.cte); latSum += dev; latMax = Math.max(latMax, dev);
      }
      // 차선 규율: 차체가 차선(같은 방향 차로 경계)에 걸친 표본, 5초 넘게 걸친 표본, 양방향 도로 중앙선을 넘은 표본.
      // 교차로 20 m 안, 골목, 장애물을 비켜 가는 중(ov, nud)은 뺀다. 차로 경계는 차로 중심 사이 가운데다.
      // 갈림길 앞에서 두 차로 중심이 차 폭보다 가깝게 모이는 구간은 경계로 세지 않는다: 어느 차로에 있어도 차체가 그 경계를 넘으므로 차선 규율을 잴 수 없다.
      //   (2026-12-19: 종로3가 걸친 표본 81개 가운데 51개가 이런 구간이었고 main도 79개 가운데 46개로 같았다. 주행이 빨라져 표본 수가 줄면 비율만 올랐다.)
      if (!nearNode && Math.abs(v) > 2 && !e.al && !e.ys && !AP.ov && !AP.nud) {
        const X = traffic.apm.X, nL = X.laneCount(e), c = [];
        for (let l = 0; l < nL; l++) { const q = X.laneOff(e, l, 0.2, AP.s); if (!c.length || q - c[c.length - 1] > 0.5) c.push(q); }
        const o = []; X.sample(e, [AP.s], o);
        const lo = -(car.pos.x - o[0]) * o[3] + (car.pos.z - o[1]) * o[2], hw = spec.width / 2;
        let sd = false;
        for (let l = 1; l < c.length; l++) { if (c[l] - c[l - 1] < spec.width) continue; const b = (c[l - 1] + c[l]) / 2; if (lo - hw < b - 0.3 && lo + hw > b + 0.3) sd = true; }
        lnN++;
        if (lcE === e && lcL !== AP.lane) { lcN++; if (process.env.AP_LDBG) console.log(name, 'LC', e.id, lcL, '->', AP.lane, 'mob', AP.mobN | 0, 's', Math.round(AP.s), Math.round(e.L), 'v', v.toFixed(1)); } lcE = e; lcL = AP.lane;
        if (sd && process.env.AP_LDBG) { const tg = X.laneOff(e, AP.lane, spec.width, AP.s); console.log(name, 'strad', Math.abs(lo - tg) < 0.4 ? 'TGT' : 'MOV', e.id, e.w, e.sep | 0, e.ow | 0, 'n', nL, c.map(q => q.toFixed(1)).join(','), 'lo', lo.toFixed(2), 'tg', tg.toFixed(2), 'lane', AP.lane, 'lat', AP.lat.toFixed(2), 's', Math.round(AP.s), Math.round(e.L), 'v', v.toFixed(1), 't', Math.round(t)); }
        if (sd) { stradN++; stradT += 0.2; if (stradT > 5) stradL++; } else stradT = 0;
        if (!e.sep && !e.ow && c.length > 1 && lo - hw < c[0] - (c[1] - c[0]) / 2 - 0.3) { centreN++; if (process.env.AP_DEBUG) console.log(name, 'centre', e.id, Math.round(car.pos.x), Math.round(car.pos.z), lo.toFixed(2), c.map(q => q.toFixed(1)).join(',')); }
      }
      for (const ag of traffic.agents) {
        if (!ag.active) continue;
        const dx = ag.motion[4] - car.pos.x, dz = ag.motion[6] - car.pos.z;
        if (Math.abs(ag.motion[5] - car.pos.y) < 3.5 && obbHit(dx, dz, fx, fz, spec.length - 0.6, spec.width - 0.5, ag.motion[7], ag.motion[8], ag.len - 0.6, ag.wid - 0.5)) { if (!ovSet.has(ag.slot)) { ovSet.add(ag.slot); ovl++; if (Math.abs(v) >= .3) own++; if (process.env.AP_DEBUG) console.log(name, 'hit', ag.kind, Math.round(car.pos.x), Math.round(car.pos.z), v.toFixed(1), ag.motion[1].toFixed(1), 'along', (dx * fx + dz * fz).toFixed(1), 'lat', (dx * fz - dz * fx).toFixed(1), 'dot', (fx * ag.motion[7] + fz * ag.motion[8]).toFixed(2), 'ag', ag.edge?.id, ag.swT?.toFixed(1), ag._who, ag._whoH, ag.stuckT?.toFixed(1), ag.blockT?.toFixed(1), ag.lo?.toFixed(1), 'me', AP.path[AP.k]?.id, Math.round(AP.s), JSON.stringify(AP.rv), AP.path[AP.k]?.al, t.toFixed(0), 'lat', AP.lat.toFixed(2), 'cte', AP.cte.toFixed(2), 'lane', AP.lane, 'sig', AP.sig, JSON.stringify(AP.lc && { s0: Math.round(AP.lc.s0), l0: +AP.lc.l0.toFixed(2), len: Math.round(AP.lc.len) })); } }
      }
    }
    if (traffic.autopiloting) traffic.autopilot(false);
    const r = { name, route: Math.round(route), reach: AP.reach, km: +(dist / 1000).toFixed(2), arrived, sec: Math.round(t), kmh: +(dist / Math.max(1, t) * 3.6).toFixed(1), stoppedSec: Math.round(stopped), offPct: +(100 * off / Math.max(1, n)).toFixed(1), laneDevAvg: +(latSum / Math.max(1, n)).toFixed(2), straddlePct: +(100 * stradN / Math.max(1, lnN)).toFixed(1), longStraddlePct: +(100 * stradL / Math.max(1, lnN)).toFixed(1), centrePct: +(100 * centreN / Math.max(1, lnN)).toFixed(1), lcPerKm: +(lcN / Math.max(0.1, dist / 1000)).toFixed(2), maxLatAcc: +maxLatAcc.toFixed(1), hardBrakesPerKm: +(hard / 30 / Math.max(0.1, dist / 1000)).toFixed(2), reds, crosses, hits: ovl, own, alley: Math.round(alT), busLane: Math.round(busT), tail: [AP.tail, AP.tN, +(AP.gd || 0).toFixed(0)], goalM: +Math.hypot(car.pos.x - gx, car.pos.z - gz).toFixed(1), piers: piers.length, pierHits: sHits, errs, hb, why: Object.fromEntries(Object.entries(why).map(([a, b]) => [a, Math.round(b)])) };
    rows.push(r);
    if (hump) { console.log('[autopilot-drive] 과속방지턱', (humpV * 3.6).toFixed(1), 'km/h'); assert.ok(humpV > 1 && humpV < 27 / 3.6, name + ': over the speed hump at ' + (humpV * 3.6).toFixed(1) + ' km/h'); }
    if (mode === 'out') {
      // 신촌에서 고가 기둥을 피하려고 옮긴 오른쪽 차로에 자전거가 있었다.
      // 같은 지점, 속도와 방향에서 2초간 실제 범퍼 판정으로 간격을 확인한다.
      async function followProbe(X, side = 0) {
        const testCar = { id: car.id, pos: new THREE.Vector3(-3431.194, 0, 1200.328), yaw: 4.934, speed: 7.917, steer: .125 };
        const rider = { on: true }, bikes = bikeObstacles([rider]);
        const follow = createAutopilot({ ...X, st: { mode: 'drive', car: testCar },
          sig: () => 0, hit: () => false, obs(x, z, r, add) { bikes(x, 0, z, r, add); } });
        await new Promise(setImmediate);
        assert.ok(follow.set(true, gx, gz));
        const angle = Math.atan2(100, -41), dx = Math.sin(angle), dz = Math.cos(angle), speed = 4.094;
        const advance = s => bikePose(rider, -3424.974 + dx * s - dz * side, 0, 1199.504 + dz * s + dx * side, dx, dz, speed);
        advance(0);
        for (let frame = 0; frame < 60; frame++) {
          follow.update(dt);
          if (side) assert.notEqual(follow.AP.why[3]?.ref, rider.obstacle.ref, 'next lane stays clear');
          else if (!frame || frame === 5) assert.equal(follow.AP.why[3]?.ref, rider.obstacle.ref, '자전거를 앞차로 인식');
          stepCar(testCar, spec, dt);
          advance((frame + 1) * dt * speed);
          assert.ok(!touch(drivingBody(testCar, spec), rider.obstacle, .52, dt, dx * speed, dz * speed), '자전거와 접촉');
        }
        if (side) assert.ok((testCar.pos.x - rider.obstacle.x) * dx + (testCar.pos.z - rider.obstacle.z) * dz > 0,
          'continue past a rider in the adjacent lane');
        else assert.ok(testCar.speed > 0 && testCar.speed < speed + .5, '자전거 뒤에서 서행');
      }
      const X = traffic.apm.X;
      await followProbe(X);
      // At the west edge of a 500 m HD query the outer lane on this
      // Sinchon approach moved from 4.55 m to 2.94 m. Replay the partial
      // fit without depending on the completion order of nearby loads.
      const approach = G.edges.find(e => e.pts[0] === -3448 && e.pts[1] === 1203 && e.pts[2] === -3348 && e.pts[3] === 1162);
      assert.ok(approach, 'Sinchon approach');
      const offsets = [-3.155, -.136, 2.938];
      const partial = { ...X,
        laneCount: e => e === approach ? offsets.length : X.laneCount(e),
        laneOff: (e, l, w, s) => e === approach ? offsets[l] : X.laneOff(e, l, w, s),
      };
      await followProbe(partial);
      await followProbe(partial, -5.6);

      // Without a rider or other traffic, this straight approach used to
      // plan a move left immediately and drift out of the outer lane after 3 s.
      const steady = { id: car.id, pos: new THREE.Vector3(-3431.194, 0, 1200.328), yaw: 4.934, speed: 7.917, steer: .125 };
      const through = createAutopilot({ ...partial, st: { mode: 'drive', car: steady },
        sig: () => 0, hit: () => false, obs() {} });
      await new Promise(setImmediate);
      assert.ok(through.set(true, gx, gz));
      assert.ok(through.AP.path[0] === approach && through.AP.s < 17, '신촌 진입');
      const startS = through.AP.s;
      for (let frame = 0; frame < 96; frame++) {
        through.update(dt);
        assert.equal(through.AP.lane, 2, '신촌 직진 차로 유지');
        assert.equal(through.AP.pn, null, 'no pending move into the middle lane');
        stepCar(steady, spec, dt);
      }
      assert.ok(through.AP.k === 0 && through.AP.s > startS + 20, '직진하며 20 m 이상 전진');

      // 신촌오거리 동쪽 방향. 정차한 구급차 뒤에서 4초 기다리면
      // 정지 차량 우회만 중앙 버스전용차로로 들어가 차체가 걸쳤다.
      const c = { id: car.id, pos: new THREE.Vector3(-3660.286, 0, 1255.717), yaw: 4.369, speed: 0 };
      const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), amb = FleetSpecs.ambulance;
      const front = { kind: 0, x: c.pos.x + fx * 7, z: c.pos.z + fz * 7, y: 0,
        ref: { sig: 3, len: amb.length, wid: amb.width, motion: [0, 0, 0, 0, 0, 0, 0, fx, fz] } };
      const right = { ...front, x: c.pos.x - fz * 3.6, z: c.pos.z + fx * 3.6 };
      let occupied = true;
      const probe = createAutopilot({ ...traffic.apm.X, st: { mode: 'drive', car: c },
        sig: () => 0, hit: () => false, obs(x, z, r, add) { add(front); if (occupied) add(right); } });
      await new Promise(setImmediate);
      assert.ok(probe.set(true, gx, gz));
      const state = probe.AP, road = state.path[0];
      assert.ok((probe.busOf(road) & 1) && probe.X.laneCount(road) === 3 && state.lane === 1, '신촌 일반차로');
      for (let i = 0; i < 121; i++) probe.update(1 / 30);
      assert.equal(state.lane, 1, '오른쪽이 막히면 중앙 버스차로에 들어가지 않고 대기');
      occupied = false;
      probe.update(1 / 30);
      assert.equal(state.ov?.l, 2, '정차 구급차 옆 일반차로로 우회');
    }
    console.log('[autopilot-drive]', JSON.stringify(r));
  }
  // 골목 출발 때 4→3차로 합류에서 SUV 뒤 모서리를 보고 제동하기엔 이미 늦었다.
  if (!only || only.includes('직진합류')) {
    await traffic.prepareAutopilot();
    const X = traffic.apm.X, suv = FleetSpecs.suv_mid;
    piers.length = 0;
    // A pedestrian on the carriageway has no vehicle motion array. Keep braking for them.
    const walker = { kind: 1, x: 118, y: 0, z: 5.25, r: .45, ref: {} };
    const straight = Object.assign(X.mkEdge(1, 14, [0, 0, 400, 0]), { id: 0, u: 0, v: 1, ow: 1 });
    const car = { id: 'sedan_c', pos: new THREE.Vector3(105, 0, 5.25), yaw: -Math.PI / 2, speed: 10, steer: 0 };
    const pilot = createAutopilot({ ...X, st: { mode: 'drive', car }, edges: [straight], nodes: [], tb: () => null,
      edgesNear: (x, z, add) => add(0), laneOff: (e, l) => 3.5 * (l - 1.5),
      road: () => true, hit: () => false, obs(x, z, r, add) { add(walker); } });
    assert.ok(pilot.set(true, 390, 0));
    pilot.update(1 / 60);
    assert.equal(pilot.AP.why?.[3], walker);
    assert.ok(pilot.AP.aD < 0, '차도 위 보행자 앞에서 감속');
    // A stationary vehicle ahead was being counted in the queue behind
    // the car. Let the car back out, still respecting the rear bumper,
    // approaching traffic and a person walking into the same space.
    for (const rear of ['clear', 'car', 'moving', 'walker']) {
      const car = { id: 'sedan_c', pos: new THREE.Vector3(105, 0, 5.25), yaw: -Math.PI / 2, speed: 0, steer: 0 };
      const stopped = (x, speed = 0) => ({ kind: 0, x, y: 0, z: 5.25,
        ref: { kind: 'suv_mid', lane: 3, edge: straight, lo: 5.25, len: suv.length, wid: suv.width,
          motion: [x, speed, 0, 0, x, 0, 5.25, 1, 0] } });
      const front = stopped(110.2);
      const obstacle = rear === 'walker' ? { ...walker, x: 100 } :
        rear === 'moving' ? stopped(91, 6) : rear === 'car' ? stopped(99.9) : null;
      const backed = createAutopilot({ ...X, st: { mode: 'drive', car }, edges: [straight], nodes: [], tb: () => null,
        edgesNear: (x, z, add) => add(0), laneOff: (e, l) => 3.5 * (l - 1.5),
        road: () => true, hit: () => false, obs(x, z, r, add) { add(front); if (obstacle) add(obstacle); } });
      assert.ok(backed.set(true, 390, 0));
      backed.AP.rv = { x: car.pos.x, z: car.pos.z, t: 0 };
      backed.update(1 / 30);
      assert.equal(car.ai.a < 0, rear === 'clear', '후진 경로 확인 ' + rear);
    }
    // A slow SUV at the start of the next link is still moving sideways.
    // Compare the same separation with the driver steering away from us.
    for (const lv of [1, -1, 0]) {
      const edges = [0,1,2].map(id => Object.assign(X.mkEdge(1, 14, [140*id, 0, 140*(id+1), 0]),
        { id, u: id, v: id+1, ow: 1 }));
      const car = { id: 'sedan_c', pos: new THREE.Vector3(132, 0, 5.25), yaw: -Math.PI / 2, speed: 10, steer: 0 };
      const ref = { kind: 'suv_mid', lane: 2, len: suv.length, wid: suv.width, edge: edges[1], lo: 2.55, lv,
        motion: [3, 3, 0, 0, 143, 0, 2.55, 1, 0] };
      const other = { kind: 0, x: 143, y: 0, z: 2.55, ref };
      const pilot = createAutopilot({ ...X, st: { mode: 'drive', car }, edges, nodes: [], tb: () => null,
        edgesNear: (x, z, add) => edges.forEach(e => add(e.id)), laneOff: (e, l) => 3.5 * (l - 1.5),
        road: () => true, hit: () => false, obs(x, z, r, add) { add(other); } });
      assert.ok(pilot.set(true, 390, 0));
      pilot.update(1 / 30);
      assert.equal(pilot.AP.why?.[3] === other, lv > 0, '다가오는 옆 차로 차량만 미리 감속');
      if (lv > 0) assert.ok(pilot.AP.aD < 0 && pilot.AP.aD >= -3.5, '접근 예상에 따른 완만한 감속');
    }
    // The continuing car also needs space when a longer bus loses its lane.
    for (const hz of [30, 60]) for (const merge of [true, false]) for (const bus of [true, false]) {
      const leader = bus ? { length: 11, width: 2.5 } : suv;
      const edges = [0, 1, 2].map(id => Object.assign(X.mkEdge(1, merge && id ? 10.5 : 14, [140 * id, 0, 140 * (id + 1), 0]),
        { id, u: id, v: id + 1, ow: 1 }));
      const car = { id: 'sedan_c', pos: new THREE.Vector3(105, 0, bus ? 1.75 : 5.25), yaw: -Math.PI / 2, speed: 13, steer: 0 };
      const motion = new Float64Array(14), ref = { kind: bus ? 'blueBus' : 'suv_mid', isBus: bus,
        lane: bus ? 3 : 2, len: leader.length, wid: leader.width, motion, nx: edges[1] };
      const other = { kind: 0, y: 0, ref };
      const pilot = createAutopilot({ ...X, st: { mode: 'drive', car }, edges, nodes: [], tb: () => null,
        edgesNear: (x, z, add) => edges.forEach(e => add(e.id)), laneOff: (e, l) => 3.5 * (l - (X.laneCount(e) - 1) / 2),
        road: () => true, hit: () => false, obs(x, z, r, add) { add(other); } });
      assert.ok(pilot.set(true, 390, 0) && pilot.AP.lane === (bus ? 2 : 3));
      for (let i = 0; i < hz * 5; i++) {
        const x = 133 + 6 * i / hz, shift = merge ? Math.max(0, Math.min(1.75, (x - 140) / 4)) : 0;
        const z = bus ? 5.25 - shift : 1.75 + shift;
        ref.lane = bus && !(merge && x >= 140) ? 3 : 2;
        ref.edge = edges[+(x >= 140)]; ref.lo = z; other.x = x; other.z = z;
        motion.set([x % 140, 6, 0, 0, x, 0, z, 1, 0]);
        pilot.update(1 / hz);
        if (!i) assert.equal(pilot.AP.why?.[3]?.ref === ref, merge, '출구 차로가 같은 옆 차량에만 미리 양보');
        assert.ok(pilot.AP.aD >= -6, '차로 합류 급제동');
        stepCar(car, spec, 1 / hz);
        assert.ok(!obbHit(x - car.pos.x, z - car.pos.z, -Math.sin(car.yaw), -Math.cos(car.yaw),
          spec.length, spec.width, 1, 0, leader.length, leader.width), '합류 중 차량 접촉 ' + ref.kind);
      }
      assert.ok(car.pos.x > 140, '합류 후 직진');
    }
  }
  // 빈 직선에서는 차로를 지키되 신호 대기와 무관하게 멈춘 앞차는 조향할 거리가 남았을 때 피한다.
  if (!only || only.includes('직진정차')) {
    await traffic.prepareAutopilot();
    const X = traffic.apm.X;
    piers.length = 0;
    for (const hz of [30, 60]) for (const mode of ['stopped', 'blocked', 'close', 'red', 'queue', 'empty']) {
      const edges = [0, 1, 2].map(id => Object.assign(X.mkEdge(1, 10.5, [140 * id, 0, 140 * (id + 1), 0]),
        { id, u: id, v: id + 1, ow: 1 }));
      const red = mode === 'red', blocked = mode === 'blocked', queue = red || mode === 'queue', close = mode === 'close';
      if (red) edges[0].el = 0;
      const car = { id: 'sedan_c', pos: new THREE.Vector3(24, 0, 3.5), yaw: -Math.PI / 2, speed: close ? 9 : 5, steer: 0 };
      const x = red ? 140 - 6 - spec.length / 2 : blocked || close ? 48 : 63;
      const stopped = (x, z, lane) => ({ kind: 0, x, y: 0, z, ref: { edge: edges[0], lane,
        _who: mode === 'queue' ? 0 : -1, len: spec.length, wid: spec.width, motion: [x, 0, 0, 0, x, 0, z, 1, 0] } });
      const front = stopped(x, 3.5, 2), side = stopped(36, 0, 1);
      let occupied = blocked;
      const pilot = createAutopilot({ ...X, st: { mode: 'drive', car }, edges, nodes: [], tb: () => null,
        edgesNear: (x, z, add) => edges.forEach(e => add(e.id)), laneCount: () => 3, laneOff: (e, i) => 3.5 * (i - 1),
        lights: [[0, 0, 1, 0, 0, 0, 0]], sig: () => +red, stopRem: () => 6, inBox: () => false,
        road: (x, z) => Math.abs(z) <= 5.25, obs(x, z, radius, add) {
          if (mode !== 'empty' && Math.hypot(x - front.x, z - front.z) <= radius) add(front);
          if (occupied && Math.hypot(x - side.x, z - side.z) <= radius) add(side);
        } });
      assert.ok(pilot.set(true, 390, 0) && pilot.AP.lane === 2);
      for (let i = 0; i < hz * (queue ? 22 : 15) && car.pos.x <= x + 5; i++) {
        occupied = blocked && i < 6 * hz;
        pilot.update(1 / hz);
        stepCar(car, spec, 1 / hz);
        // 60 Hz에서 범퍼 간격 1.24982 m에 도달한 순간 경로 표본이 1에서 0으로 바뀌며 급제동했다.
        if (close) assert.ok(pilot.AP.aD >= -6, '평행 정차 차량에서 멀어지며 급제동');
        if (mode !== 'empty') assert.ok(!obbHit(x - car.pos.x, 3.5 - car.pos.z, -Math.sin(car.yaw), -Math.cos(car.yaw),
          spec.length, spec.width, 1, 0, spec.length, spec.width), '직진 중 정차 차량 접촉');
        if (queue || occupied || mode === 'empty') assert.equal(pilot.AP.lane, 2, '직진 차로 유지 ' + mode);
      }
      if (queue) assert.ok(car.speed < .3 && car.pos.x < x - spec.length, '대기 행렬 뒤 정차');
      else assert.ok(car.pos.x > x + 5 && pilot.AP.lane === (mode === 'empty' ? 2 : 1), '직진 중 정차 차량 통과 ' + mode);
    }
  }
  // 강남역에서 골목으로 가던 중 기둥을 피해 오른쪽으로 두 차로를 옮겨야 했다.
  // 첫 변경 또는 두 번째 변경을 나란히 가는 차가 막으면 조향할 거리를 남기고 기다린다.
  if (!only || only.includes('기둥우회')) {
    await traffic.prepareAutopilot();
    const X = traffic.apm.X, dt = 1 / 30;
    const edge = X.mkEdge(1, 12, [0, 0, 200, 0]);
    edge.id = 0;
    const lane = i => (i - 1.5) * 3;
    piers.length = 0;
    for (let i = 0; i < 3; i++) piers.push({ x: 50, z: lane(i), r: .8 });
    for (const blocked of [2, 3]) {
      const car = { id: 'sedan_c', pos: new THREE.Vector3(4, 0, lane(1)), yaw: -Math.PI / 2, speed: 9, steer: 0 };
      const beside = { kind: 0, x: 0, y: 0, z: lane(blocked),
        ref: { len: spec.length, wid: spec.width, motion: [0, 0, 0, 0, 0, 0, 0, 1, 0] } };
      let occupied = true;
      const pilot = createAutopilot({ ...X, st: { mode: 'drive', car }, edges: [edge], nodes: [], edgesNear: (x, z, add) => add(0),
        laneCount: () => 4, laneOff: (_, i) => lane(i), road: (x, z) => Math.abs(z) <= 6,
        obs(x, z, r, add) { if (occupied) add(beside); } });
      assert.ok(pilot.set(true));
      for (let i = 0; i < 30 * 32 && car.pos.x < 60; i++) {
        occupied = i < 30 * 18;
        beside.x = car.pos.x;
        beside.ref.motion[1] = car.speed;
        pilot.update(dt);
        if (occupied) assert.ok(pilot.AP.lane < blocked, '옆 차가 있는 동안 진입 금지');
        assert.ok(!stepCar(car, spec, dt), '기둥 접촉');
        assert.ok(car.speed > -.3, '후진 없이 기둥 우회');
      }
      assert.ok(car.pos.x >= 60 && Math.abs(car.pos.z - lane(3)) < .5, '두 차로를 옮겨 기둥 통과');
    }
    piers.length = 0;
  }
  // 여의도 분기에서는 자전거가 직진할 때 차가 회전하며 앞 모서리로 접촉했다.
  // 분기 직전의 위치, 속도와 조향에서 시작해 실제 지도와 범퍼 판정으로 확인한다.
  if (!only || only.includes('여의도분기')) {
    await traffic.prepareAutopilot();
    const start = { id: 'sedan_c', pos: new THREE.Vector3(-1989.226, 0, 5845.765), yaw: 4.16033, speed: 12.479, steer: -.06109 };
    piers.length = 0;
    loadAround(start.pos.x, start.pos.z);
    // 단독 실행에서도 시작 위치의 정밀도로지도와 연석을 준비한다.
    st.car = { ...start, pos: start.pos.clone(), speed: 0 };
    st.pos.copy(start.pos);
    traffic.onTeleport(st.pos);
    for (let i = 0; i < 30; i++) {
      traffic.update(1 / 30, st.pos, st.car.pos, { active: [], crowd: [] });
      if (i % 5 === 0) await new Promise(setImmediate);
    }
    for (const hz of [30, 60]) for (const offset of [-.1, 0, .1]) {
      const car = { ...start, pos: start.pos.clone() };
      const rider = { on: true }, bikes = bikeObstacles([rider]);
      const pilot = createAutopilot({ ...traffic.apm.X, st: { mode: 'drive', car },
        sig: () => 0, obs(x, z, r, add) { bikes(x, 0, z, r, add); } });
      await new Promise(setImmediate);
      assert.ok(pilot.set(true, -3177, 5871));
      const dt = 1 / hz, dx = 3 / Math.sqrt(13), dz = 2 / Math.sqrt(13), speed = 5.124;
      const advance = s => bikePose(rider, -1982.339 + dx * s, 0, 5855.210 + dz * s, dx, dz, speed);
      advance(offset * speed);
      let yielded = false;
      for (let i = 0; i < 4.2 * hz; i++) { // 다 세웠다가 자전거가 지나면 다시 나아간다
        pilot.update(dt);
        if (pilot.AP.why?.[3]?.ref === rider.obstacle.ref) yielded = true;
        stepCar(car, spec, dt);
        advance(((i + 1) * dt + offset) * speed);
        assert.ok(!touch(drivingBody(car, spec), rider.obstacle, .52, dt, dx * speed, dz * speed), '여의도 분기 자전거 접촉 ' + [hz, offset]);
      }
      assert.ok(yielded && pilot.AP.k > 0 && car.speed > 0, '자전거에 양보하며 분기로 진입');
    }
  }
  // 원효대교, 이촌동. 실제 그래프의 고가와 하부 분기에서 Z의 계획과
  // 조향을 확인한다. 평면 시험이므로 주변 차량과 지형 판정은 제외한다.
  if (!only || only.includes('한강분기')) {
    await traffic.prepareAutopilot();
    const X = traffic.apm.X, pilot = createAutopilot({ ...X, road: () => true, hit: () => false, obs() {} });
    const pose = (e, l, s) => {
      const p = [];
      X.sample(e, [s], p);
      const d = X.laneOff(e, l, spec.width, s);
      return [p[0] - d * p[3], p[1] + d * p[2], Math.atan2(-p[2], -p[3])];
    };
    let count = 0;
    function drive(ri, lane, distance, goalLane) {
      const e = G.edges.find(q => q.ri === ri && q.laneRoutes);
      const [next, target] = e.laneRoutes[lane], [x, z, yaw] = pose(e, lane, e.L - distance);
      const car = st.car = { id: 'sedan_c', pos: new THREE.Vector3(x, 0, z), yaw, speed: 12, steer: 0 };
      const tag = 'Z ' + ri + '/' + lane + ' ' + distance + 'm';
      const goal = e.laneRoutes[goalLane];
      assert.ok(pilot.set(true, ...goal ? pose(goal[0], goal[1], Math.min(goal[0].L - 8, 140)).slice(0, 2) : []), tag);
      const a = pilot.AP;
      assert.equal(a.path[0].ri, ri, tag + ' start');
      let crossed = false;
      for (let i = 0; i < 600 && a.on; i++) {
        pilot.update(1 / 30);
        if (a.k === 1 && !crossed) {
          assert.deepEqual([a.pl, a.path[1].ri, a.lane], [lane, next.ri, target], tag);
          crossed = true;
        }
        if (a.k === 1 && a.s >= 24) {
          const error = Math.abs(a.lat - X.laneOff(next, target, spec.width, a.s));
          assert.ok(error < 1, tag + ' lateral error ' + error);
          count++;
          return;
        }
        stepCar(car, spec, 1 / 30);
      }
      assert.fail(tag + ' could not finish the merge');
    }
    for (const ri of [1220, 1228, 1225, 1255, 1341, 1343, 1339]) {
      const r = G.edges.find(e => e.ri === ri && e.laneRoutes).laneRoutes;
      for (let l = 0; l < r.length; l++) drive(ri, l, 95, l);
    }
    drive(1225, 0, 95);
    drive(1255, 3, 35);
    drive(1343, 0, 35);
    // 출구를 놓친 뒤에는 분리대를 가로지르지 않고 현재 차로를 이어 간다.
    drive(1225, 4, 14, 0);
    assert.equal(count, 28);
    console.log('[autopilot-drive] Han River lane transitions', count);
  }
  // 서울대입구 부근의 짧은 연결로. 안쪽에서 먼저 진입한 SUV가 우리 차로로 붙었다.
  // 접촉 시 측정값을 기준으로 그 전 1.2초를 역산해 SUV 한 대만 재현한다.
  if (!only || only.includes('관악합류')) {
    await traffic.prepareAutopilot();
    const X = traffic.apm.X, suv = FleetSpecs.suv_c;
    const start = new THREE.Vector3(-1508.671, 0, 7965.061);
    piers.length = 0;
    loadAround(start.x, start.z);
    st.car = { id: 'sedan_c', pos: start.clone(), speed: 0, yaw: 4.515 };
    st.pos.copy(start);
    traffic.onTeleport(st.pos);
    for (let i = 0; i < 30; i++) {
      traffic.update(1 / 30, st.pos, st.car.pos, { active: [], crowd: [] });
      if (i % 5 === 0) await new Promise(setImmediate);
    }
    for (const hz of [30, 60]) for (const fast of [true, false]) {
      const dt = 1 / hz;
      const car = { id: 'sedan_c', pos: start.clone(), speed: 1.35, yaw: 4.515, steer: -.036 };
      const motion = new Float64Array(14), ref = { kind: 'suv', lane: 1, wid: suv.width, len: suv.length, motion };
      const other = { kind: 0, y: 0, ref };
      const pilot = createAutopilot({ ...X, st: { mode: 'drive', car }, sig: () => 0, obs(x, z, r, add) { add(other); } });
      // The starting wheel angle scrubs a little speed before yaw settles.
      // At 60 Hz the first step can be 1.34999865 m/s with no brake input.
      // Compare that step with the identical drive on the empty merge.
      const free = fast && { ...car, pos: car.pos.clone() };
      const alone = fast && createAutopilot({ ...X, st: { mode: 'drive', car: free }, sig: () => 0, obs() {} });
      await new Promise(setImmediate);
      assert.ok(pilot.set(true, -903, 8843));
      if (fast) {
        assert.ok(alone.set(true, -903, 8843));
        alone.update(dt);
        stepCar(free, spec, dt);
      }
      const edge = ref.edge = pilot.AP.path[1], p = [];
      assert.ok(edge?.pts[0] === -1505 && edge.pts[1] === 7960, '관악 합류 지점');
      const advance = t => {
        const a = t < 0 ? 1.1 : .82;
        const s = fast ? .212 + 10 * (t + 1.2) : 3.631 + 4.169 * t + a * t * t;
        const target = X.laneOff(edge, ref.lane, suv.width, s);
        ref.lo = Math.min(target, 4.189 + 1.77 * t + .385 * Math.min(0, t) ** 2);
        ref.lv = ref.lo === target ? 0 : 1.77 + .77 * Math.min(0, t);
        X.sample(edge, [s], p);
        other.x = p[0] - ref.lo * p[3]; other.z = p[1] + ref.lo * p[2];
        motion.set([s, fast ? 10 : 4.169 + 2 * a * t, 0, 0, other.x, 0, other.z, p[2], p[3]]);
      };
      const overlap = () => obbHit(other.x - car.pos.x, other.z - car.pos.z, -Math.sin(car.yaw), -Math.cos(car.yaw),
        spec.length, spec.width, p[2], p[3], suv.length, suv.width);
      advance(-1.2);
      let yielded = false;
      for (let i = 0; i < 5 * hz; i++) {
        pilot.update(dt);
        if (pilot.AP.why?.[3]?.ref === ref && car.ai.b) yielded = true;
        advance((i + 1) * dt - 1.2);
        assert.ok(!overlap(), '관악 합류 SUV 접촉 ' + [hz, i]);
        stepCar(car, spec, dt);
        assert.ok(!overlap(), '관악 합류 주행 중 SUV 접촉 ' + [hz, i]);
        if (fast && i < hz) {
          assert.equal(car.ai.b, 0, '이미 앞을 벗어날 SUV에 제동 금지');
          assert.ok(car.speed >= (i ? 1.35 : free.speed), '이미 앞을 벗어날 SUV에 급제동 금지');
        }
      }
      assert.ok((fast || yielded) && pilot.AP.k > 0 && car.speed > 1, '관악 합류 후 주행 재개');
    }
  }
  // 사당에서 3+3차로가 2+4차로로 바뀐다. 안쪽 차로로 끝까지 가면
  // 경계에서 마주 오는 택시와 서로 기다린다.
  if (!only || only.includes('사당직진')) {
    await traffic.prepareAutopilot();
    const X = traffic.apm.X, [x, z] = place('사당');
    const e = G.edges.find(e => e.pts[0] === 271 && e.pts[1] === 9035 && e.pts[2] === 136 && e.pts[3] === 9100);
    const link = G.edges.find(n => n.u === e?.v && n.pts[2] === 121 && n.pts[3] === 9107);
    const facing = link && G.edges.find(n => n.u === link.v && n.v === link.u);
    assert.ok(e && link && facing, '사당 양방향 도로와 16.6 m 연결 구간');
    const p = [], s = e.L - 66;
    X.sample(e, [s], p);
    piers.length = 0;
    loadAround(p[0], p[1]);
    st.pos.set(p[0], 0, p[1]);
    st.car = { id: 'sedan_c', pos: st.pos.clone(), speed: 0, yaw: Math.atan2(-p[2], -p[3]) };
    traffic.onTeleport(st.pos);
    for (let i = 0; i < 30; i++) {
      traffic.update(1 / 30, st.pos, st.car.pos, { active: [], crowd: [] });
      if (i % 5 === 0) await new Promise(setImmediate);
    }
    assert.deepEqual([X.laneCount(e), X.laneCount(link), X.laneCount(facing)], [3, 2, 4]);
    // 주행 중 정체가 재현된 위치와 차체 크기
    const taxi = { kind: 0, x: 131.414, y: 0, z: 9101.23, ref: { kind: 'taxi', edge: facing,
      lane: 0, len: 4.91, wid: 1.86, motion: [11.879, 0, 0, 0, 131.414, 0, 9101.23, .905, -.425], _who: 3 } };
    for (const hz of [30, 60]) {
      const offset = X.laneOff(e, 0, spec.width, s);
      const car = { ...st.car, pos: new THREE.Vector3(p[0] - p[3] * offset, 0, p[1] + p[2] * offset), speed: 7, steer: 0 };
      const m = [s, 7, 0, 0, 0, 0, 0, p[2], p[3]];
      const side = { kind: 0, y: 0, ref: { edge: e, lane: 1, len: spec.length, wid: spec.width, motion: m } };
      let beside = true;
      const pilot = createAutopilot({ ...X, st: { mode: 'drive', car }, sig: () => 0,
        obs(x, z, r, add) { if (beside) add(side); add(taxi); } });
      await new Promise(setImmediate);
      assert.ok(pilot.set(true, x - 1200, z - 1100));
      const A = pilot.AP;
      assert.ok(A.path[0] === e && A.path[1] === link && A.lane === 0);
      let signalled = false, passed = false;
      for (let i = 0; i < 14 * hz && !passed; i++) {
        beside = i < 2.5 * hz;
        const d = X.laneOff(e, 1, spec.width, A.s) - A.lat;
        m[0] = A.s; m[1] = car.speed;
        side.x = m[4] = car.pos.x - p[3] * d; side.z = m[6] = car.pos.z + p[2] * d;
        pilot.update(1 / hz);
        if (A.sig === 2 && A.lane === 0) signalled = true;
        if (beside) assert.equal(A.lane, 0, '옆 차에 양보');
        if (A.k === 1) assert.equal(A.lane, 0, '이전 2차로가 다음 1차로로 이어진다');
        stepCar(car, spec, 1 / hz);
        assert.ok(!obbHit(taxi.x - car.pos.x, taxi.z - car.pos.z, -Math.sin(car.yaw), -Math.cos(car.yaw),
          spec.length, spec.width, .905, -.425, taxi.ref.len, taxi.ref.wid), '맞은편 택시 접촉');
        passed = A.path[A.k] === link && A.s >= 10 && A.lane === 0;
      }
      assert.ok(signalled && passed, '안쪽 차로가 끝나기 전에 방향지시등을 켜고 직진 차로로 합류');
    }
  }
  // Gwanghwamun, 200 s into the fourth trip. Keep just the two large sedans
  // that share this short bend with the player. Without the one behind us,
  // reversing already clears the jam. Replay the measured positions and curve
  // so an unrelated change in earlier trips cannot hide the stand-off.
  if (!only || only.includes('광화문회전')) {
    await traffic.prepareAutopilot();
    piers.length = 0;
    const car = st.car = { id: 'sedan_c', pos: new THREE.Vector3(-60.328, 0, -577.995), speed: 0, yaw: .03278, steer: 0 };
    st.pos.copy(car.pos);
    loadAround(car.pos.x, car.pos.z);
    traffic.autopilot(false);
    traffic.onTeleport(st.pos);
    for (let i = 0; i < 30; i++) traffic.update(1 / 30, st.pos, car.pos, { active: [], crowd: [] });
    assert.ok(traffic.autopilot(true, -829, 1254));
    const AP = traffic.apm.AP;
    const k = AP.path.findIndex(e => e.pts[0] === -73 && e.pts[1] === -964);
    assert.ok(k > 0);
    const [entry, bend, exit] = AP.path.slice(k, k + 3);
    const rear = G.edges.find(e => e.pts[0] === -101 && e.pts[1] === -958 && e.pts[2] === -82);
    const link = rear && G.edges.find(e => e.u === rear.v && e.v === entry.u);
    assert.ok(link && bend.pts[0] === -73 && bend.pts[1] === -974);
    car.pos.set(-78.753, 0, -964.969); car.yaw = -.46566; st.pos.copy(car.pos);
    Object.assign(AP, { k, s: .969, lat: -5.753, lane: 0 });
    const [lead, back] = traffic.agents.filter(a => a.kind === 'sedan_l' && (a.slot === 3 || a.slot === 4));
    assert.ok(lead && back);
    const pair = [lead, back];
    const saved = traffic.agents.splice(0, traffic.agents.length, ...pair);
    const placeSedan = (a, edge, nx, lane, s, lo, x, z, yaw, cv) => {
      Object.assign(a, { active: true, edge, nf: edge, nx, lane, lo, cv, turn: 0, pt: 0, lv: 0, bx: bend.el,
        sig: 0, blockT: 0, stuckT: 0, off: 0, respawn: 0, swT: 0, _le: edge });
      a.motion.set([s, 0, 0, 0, x, 0, z, Math.sin(yaw), Math.cos(yaw), yaw, 0]);
    };
    placeSedan(lead, bend, exit, 0, 2.35457, -3.51469, -74.64226, -970.67152, -.926702,
      [-68.92109, -976.10754, -73.37629, -973.63243, -76.81071, -969.65356, 4.58912, 1, 1, 1.56317, 2.97935, 0, 4.3314]);
    placeSedan(back, rear, link, 2, 18.49116, -.96537, -82.95782, -961.82326, 1.803589, null);
    let waited = false, clear = false;
    const firstSpawn = lead.spawnN;
    for (let i = 0; i < 15 * 30 && !clear; i++) {
      traffic.update(1 / 30, st.pos, car.pos, { active: [], crowd: [] });
      stepCar(car, spec, 1 / 30); st.pos.copy(car.pos);
      if (AP.lsR === lead && AP.lsT > 3.9 && lead._who === 3) waited = true;
      for (const a of pair) {
        const m = a.motion;
        assert.ok(!obbHit(m[4] - car.pos.x, m[6] - car.pos.z, -Math.sin(car.yaw), -Math.cos(car.yaw),
          spec.length, spec.width, m[7], m[8], a.len, a.wid), 'Gwanghwamun contact');
      }
      clear = lead.edge === exit && lead.motion[0] > 5;
    }
    traffic.agents.splice(0, traffic.agents.length, ...saved);
    assert.equal(lead.spawnN, firstSpawn, 'the same car completes the turn');
    assert.ok(waited && clear, 'Gwanghwamun: opposing sedan clears the bend when reversing is blocked');
    console.log('[autopilot-drive] Gwanghwamun: both sedans clear of the player');
  }
  traffic.dispose();
  // 급제동은 AI 차에 받혀 밀린 프레임(push)을 빼고 센다.
  // 기준(2026-12-12 고치기 전 같은 경로): 켜면 교통 갱신이 매 프레임 오류(앞차 판단에서 ag.edge 없음), 코너 횡가속 최대 21 m/s², 신호 위반 경로당 0~4.
  // 앞 AI 차들의 신호 대기,교착 줄은 시간마다 달라 도착은 대부분(75% 이상)만 본다.
  const arrived = rows.filter(r => r.arrived).length;
  for (const r of rows) {
    assert.equal(r.errs, 0, `${r.name}: traffic update threw while on autopilot`);
    assert.ok(r.offPct <= 1.5, `${r.name}: ${r.offPct}% of samples with a corner off the carriageway`);
    // Starting here alone misses the sedan at the bend. The first three
    // trips leave traffic that used to stall the fourth 2.35 km short.
    if (r.name === '광화문' && trips[3]?.[0] === r.name) {
      assert.ok(r.arrived, `Gwanghwamun: stalled ${r.goalM} m short after ${r.sec} s`);
      assert.equal(r.hits, 0, 'Gwanghwamun turning traffic');
    }
    // The ten-trip replay reaches Sadang after nine other traffic streams.
    // A stand-off at the 3-to-2 lane transition used to pass the aggregate
    // arrival threshold while still 962 m short of the destination.
    if (r.name === '사당' && trips.length === all.length) {
      assert.ok(r.arrived, `Sadang: stalled ${r.goalM} m short after ${r.sec} s`);
      assert.equal(r.hits, 0, 'Sadang opposing traffic');
    }
    // A faster taxi from the other approach used the same exit just before the destination.
    // 서 있는 내 차 옆으로 AI 버스가 차로를 바꾸다 스치는 일은 자동 주행의 잘못이 아니므로 움직이던 중의 접촉만 본다(출발 조건을 바꾼 8번 중 예전 차도 1번).
    if (r.name === '강남역') assert.equal(r.own, 0, 'Gangnam station merge');
    assert.ok(r.laneDevAvg <= 0.4, `${r.name}: average ${r.laneDevAvg} m off the lane centre`);
    // 기준(2026-12-18 고치기 전): 차선에 걸친 표본 5~15%, 한 간선에서 차로를 오가 최대 11회/km.
    // 2026-12-19: 차 폭보다 좁게 모인 차로 사이를 경계에서 뺀 대신 한도를 10%에서 8%로 조였다 (여섯 구간 2.5 ~ 6.4%).
    assert.ok(r.straddlePct <= 8, `${r.name}: body over a lane line in ${r.straddlePct}% of samples`);
    assert.ok(r.lcPerKm <= 4, `${r.name}: ${r.lcPerKm} lane changes per km`);
    assert.ok(r.maxLatAcc <= 9, `${r.name}: lateral acceleration ${r.maxLatAcc} m/s2`);
    assert.ok(r.hardBrakesPerKm <= 1.5, `${r.name}: ${r.hardBrakesPerKm} s of braking over 6 m/s2 per km`);
  }
  assert.equal(rows.reduce((a, r) => a + r.pierHits, 0), 0, 'autopilot hit a fixed obstacle on the road');
  for (const r of rows) if (/골목/.test(r.name)) assert.ok(r.arrived && r.alley > 0 && r.goalM < 8, `${r.name}: alley route not driven (arrived ${r.arrived}, ${r.alley} s on alley roads, ${r.goalM} m from the goal)`);
  assert.ok(arrived >= Math.ceil(rows.length * 0.75), `only ${arrived} of ${rows.length} trips arrived`);
  assert.ok(rows.reduce((a, r) => a + r.reds, 0) <= 1, 'autopilot ran red lights');
  assert.ok(rows.reduce((a, r) => a + r.hits, 0) <= rows.length, 'autopilot car overlapped traffic cars');
  console.log(`[PASS] autopilot-drive: ${arrived}/${rows.length} arrived; ${rows.map(r => `${r.name} ${r.km} km ${r.kmh} km/h`).join(', ')}`);
} finally {
  globalThis.fetch = origFetch;
  delete globalThis.__game;
}
