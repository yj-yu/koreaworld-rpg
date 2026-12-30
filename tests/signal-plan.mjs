// 신호 계획(public/traffic-ext/signal-plan.js): 서로 부딪히는 방향이 함께 열리지 않고, 큰길이 골목 때문에 오래 서지 않고,
// 앞 신호를 녹색에 떠난 차가 다음 신호도 대체로 녹색에 만난다. 좌회전 차는 적색 위의 화살표에 떠난다.
// Usage: node tests/signal-plan.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { signalPhaseState, signalFlash, turnOf, SIGNAL_VEH as V, createTrafficManager, setFleetSpecs, loadTrafficPack } from '../src/traffic/index.js';
import { leftArrow, throughEnd, CYCLE_STD } from '../src/traffic/signals.js';
import { corridorOffset } from '../src/traffic/road-graph.js';
import { throughGreen, planSignals, CROSS_S } from '../public/traffic-ext/signal-plan.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const json = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const files = { 'traffic-pack.fmb': 'public/models/traffic-pack.fmb', 'seoul-signals.bin': 'public/data/seoul-signals.bin' };
const meta = json('public/data/traffic-meta.json'), world = json('public/data/world-static.json'), manifest = json('public/chunks/manifest.json');
const fetch0 = globalThis.fetch;
globalThis.fetch = async u => {
  for (const k in files) if (String(u).includes(k)) { const b = fs.readFileSync(files[k]); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return String(u).includes('traffic-meta') ? { ok: true, json: async () => meta } : { ok: false, status: 404 };
};
globalThis.__game = { env: { tod: 'noon' } };
const st = { pos: new THREE.Vector3(4377, 0, 7606), mode: 'walk', yaw: 0, vy: 0, onGround: true, car: null };
let traffic;
try {
  setTrafficMeta(meta); setFleetSpecs(world.fleetSpecs); await loadTrafficPack('models/traffic-pack.fmb');
  traffic = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, st, busLines: world.busLines });
  await traffic.readySignals;
  const { edges, nodes, lights } = traffic.graph;
  const planned = lights.filter(L => L.s1);
  const see = (L, t, ax) => ({ ...signalPhaseState(L, t, ax, {}), flash: signalFlash() });

  // 1) 한 주기 동안: 두 축이 함께 열리지 않고, 보행 녹색은 제 축 직진 녹색에만, 두 축 모두 건널 시간이 있다
  const kinds = new Map();
  for (const L of planned) kinds.set([L.s1, L.na, L.stem, L[6] & 3].join(), L);
  for (const [key, L] of kinds) {
    const cyc = L[6] & 2 ? 55 : 42, walk = [0, 0], arrow = [0, 0];
    let clear = 0, least = Infinity, was = -1;
    for (let t = 0; t < cyc * 2; t += .1) {
      const a = [see(L, t, 0), see(L, t, 1)], open = a.findIndex(s => s.veh < 1);
      assert.ok(a[0].veh === 1 || a[1].veh === 1, key + ': both axes open');
      if (open < 0) clear += .1; else { if (was >= 0 && was !== open) least = Math.min(least, clear); clear = 0; was = open; }
      if (a.some(s => s.ped)) for (const ax of [0, 1]) if (a[ax].ped && open >= 0) assert.ok(a[ax].veh <= V.GREEN_LEFT, key + ': walk light without its own green');
      for (const ax of [0, 1]) {
        if (a[ax].ped || a[ax].flash && a[ax].veh < .3) walk[ax] += .05;
        if (a[ax].veh === V.RED_LEFT) arrow[ax] += .05;
        if (a[ax].veh === V.GREEN_LEFT) assert.ok((L.stem || 0) >> ax & 1, key + ': opposing sides share a green with an arrow');
      }
    }
    assert.ok(least >= 1.3, key + ': all-red ' + least);
    assert.ok(walk.every(w => w >= 10.2), key + ': walk ' + walk);
    for (const ax of [0, 1]) {
      assert.equal(arrow[ax] > 3.8, !!leftArrow(L, ax), key + ': left arrow once a cycle');
      assert.ok(Math.abs(throughEnd(L, ax) - throughGreen(L, ax)[1]) < 1e-9, key + ': same green in the plan and the lamp');
    }
  }
  const main = planned.filter(L => L.s1 !== 21).length;
  assert.ok(planned.length > 3500 && main > planned.length * .7, `${main} of ${planned.length}`);

  { // 1b) 왼쪽으로 나갈 길이 있는 축만 좌회전 화살표를 켠다. 길 중간 횡단보도와 우회전만 되는 어귀는 그만큼 직진 녹색이 길다
    const plan = (arms, ms) => {
      const N = [[0, 0, 0, []]], E = [], at = (x, z) => N.push([x, z, 0, []]) - 1, add = (u, v, o = {}) => {
        const [ax, az] = N[u], [bx, bz] = N[v], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
        N[u][3].push(E.length); E.push({ id: E.length, u, v, L, w: 18, c: 1, el: -1, ea: 0, dx0: dx, dz0: dz, dx1: dx, dz1: dz, pts: [ax, az, bx, bz], ...o });
      };
      for (const [x, z, way] of arms) { const n = at(x, z); if (way !== 'out') add(n, 0, ms ? { ms: [[80, 0, 0]] } : { el: 0, ea: x ? 0 : 1 }); if (way !== 'in') add(0, n); }
      const L = [0, 0, 1, 0, 0, 0, 1, 12]; L.real = 1;
      for (const _ of planSignals({ edges: E, nodes: N, lights: [L] }, () => false));
      return L;
    };
    const cross = plan([[-100, 0], [100, 0], [0, -100], [0, 100]]), mid = plan([[-100, 0], [100, 0]], true), right = plan([[-100, 0, 'in'], [100, 0, 'out'], [0, 100, 'out']]);
    assert.ok(leftArrow(cross, 0) && leftArrow(cross, 1), 'a crossroads keeps both arrows');
    assert.ok(!leftArrow(mid, 0) && throughEnd(mid, 0) === mid.s1 - 4, 'a crossing between junctions has no arrow');
    assert.ok(!leftArrow(right, 0), 'nor has an approach that can only turn right');
  }

  // 2) 큰길을 곧게 달리는 차가 신호에 걸리는 비율: 배분과 연동이 없던 때와 견준다
  const box = e => Math.hypot(e.pts[0] - lights[e.el][0], e.pts[1] - lights[e.el][1]) < Math.max(10, lights[e.el][7] * .6);
  const ahead = e => { let b = null, d = .7; for (const id of nodes[e.v][3]) { const c = edges[id], q = e.dx1 * c.dx0 + e.dz1 * c.dz0; if (c.v !== e.u && q > d) { d = q; b = c; } } return b; };
  const runs = [];
  for (const e of edges) {
    if (e.id % 37 || e.c > 2 || e.L < 60 || e.ys) continue;
    const seen = new Set(), lines = [];
    let s = 0;
    for (let f = e; f && s < 3000 && !seen.has(f.id); f = ahead(f)) {
      seen.add(f.id);
      for (const [q, l, ax] of f.ms || []) lines.push([s + q - 6, l, ax]);
      if (f.el >= 0 && !box(f) && lines.at(-1)?.[1] !== f.el) lines.push([s + f.L - 14, f.el, f.ea]);
      s += f.L;
    }
    if (lines.length > 4) runs.push(lines.sort((a, b) => a[0] - b[0]));
  }
  const share = list => {
    let met = 0, red = 0;
    runs.forEach((lines, i) => {
      let t = i * 17.3, at = 0;
      for (const [s, l, ax] of lines) {
        t += Math.max(0, s - at) / 12.5; at = s; met++;
        const go = () => signalPhaseState(list[l], t, ax, {}).veh <= V.GREEN_LEFT;
        if (!go()) { red++; while (!go()) t += .25; t += 5; }
      }
    });
    return red / met;
  };
  const plain = lights.map(L => { const q = L.slice(); q[4] = corridorOffset(L[0], L[1], L[6]); return q; });
  const before = share(plain), after = share(lights);
  assert.ok(runs.length > 60 && after < .42 && after < before * .7, `red share ${before.toFixed(2)} to ${after.toFixed(2)} over ${runs.length} roads`);

  // 3) 좌회전 차: 직진 녹색에는 기다리고, 적색 위의 화살표가 켜지면 떠난다 (2026-12-25, 여의도에서 앞차가 끝없이 섰다)
  // The first update reapplies noon traffic density. Slot zero can retire
  // before reaching the light, so use the most persistent regular sedan.
  const car = traffic.agents.filter(a => a.kind === 'sedan' && !a.isBus && !a.c0 && !a.rsv && !a.xtra)
    .sort((a, b) => a.densityRoll - b.densityRoll)[0];
  assert.ok(car, 'a regular sedan is available for the left turn');
  for (const a of traffic.agents) { a.active = false; a.spT = Infinity; a.off = a !== car; }
  let left;
  for (const e of edges) if (e.el >= 0 && e.L > 70 && !box(e) && lights[e.el].s1 === 21 && leftArrow(lights[e.el], e.ea) && !(lights[e.el][6] & 2)) {
    const n = nodes[e.v][3].map(i => edges[i]).find(n => turnOf(e, n) === 1 && n.v !== e.u && n.L > 40 && !(n.el >= 0 && box(n)));
    if (n) { left = [e, n]; break; }
  }
  const [e, n] = left, L = lights[e.el], sr = nodes[e.v][3].reduce((r, id) => Math.max(r, edges[id].w / 2), e.w / 2) + 7, line = e.L - sr - car.len / 2;
  const eye = new THREE.Vector3(e.mx + 120, 0, e.mz + 120), t0 = 420 - L[4] + e.ea * L.s1;
  // This sedan represents a vehicle already approaching the stop line.
  // Keep it in service even when overnight demand removes most slots.
  car.densityRoll = 0;
  Object.assign(car, { active: true, edge: e, nf: e, nx: n, n2e: null, n2: null, turn: 1, lane: 0, cv: null, bx: -1, bxE: null, bt: 1e9 });
  car.motion.set([line - 12, 6, 0, 0, e.mx, 0, e.mz, e.dx1, e.dz1]);
  const born = car.spawnN;
  function drive(frames) {
    for (let k = 0; k < frames; k++) {
      traffic.update(1 / 30, eye, null);
      assert.ok(car.active && !car.off && car.spawnN === born, 'the same sedan stays in service for both phases');
    }
  }
  traffic.setSimTime(t0 + 1);
  drive(150);
  assert.ok(car.edge === e && car.motion[0] < line + .5 && car.motion[1] < .3, 'a left turn waits on the straight green');
  traffic.setSimTime(t0 + 13.1);
  drive(110);
  assert.ok(car.edge !== e || car.motion[0] > line + 1, 'the arrow on red releases the left turn');
  assert.equal(CROSS_S - 4, 10.5); assert.equal(CYCLE_STD, 42);
  console.log(`[PASS] signal-plan: ${planned.length} lights, ${main} favour the main road, ${kinds.size} timetables without a clash; red met at ${(before * 100).toFixed(0)}% of lights before, ${(after * 100).toFixed(0)}% now, over ${runs.length} roads`);
} finally {
  traffic?.dispose?.();
  globalThis.fetch = fetch0;
  delete globalThis.__game;
}
