// 부서진 차를 치우는 일 (public/traffic-ext/wrecks.js, tow-kit.js, dispatch.js 의 경찰차와 견인차).
// 신고, 순찰차가 뒤에 서고 고깔로 차로를 막기, 불이 꺼질 때까지 기다리기, 견인차가 지나 후진해 걸고 들어 끌고 가기, 내 차, 세워 둔 차, 못 가는 곳을 진짜 아바타와 교통 팩으로 본다.
// Clearing a wreck: police and cones, waiting for the fire, the tow truck backing up, hooking, lifting and leaving.
// Run: node tests/crash-tow.mjs
import * as THREE from 'three';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { personDouble } from './helpers/person-double.mjs';

const read = p => fs.readFileSync(new URL('../public/' + String(p).replace(/^\.?\//, ''), import.meta.url)), element = () => ({ style: {}, classList: { toggle() {} }, querySelector: element, remove() {}, appendChild() {}, addEventListener() {} });
globalThis.document = { getElementById: element, body: element(), head: element(), createElement: element };
globalThis.fetch = async p => new Response(read(p));
const three = await import('../src/three-ns.js');          // 게임이 쓰는 THREE: 없는 것을 쓰면 여기서 걸린다
globalThis.__koopLib = { THREE: { ...three }, ldJ: () => null, mkEl: element };
let alive = 0;
const avatar = { makeDouble: async (...a) => { const d = personDouble(...a), off = d.dispose; alive++; d.dispose = () => { alive--; off(); }; return d; } };

const M = await import('../src/fleet/models.js'); await M.loadTrafficPack('models/traffic-pack.fmb');
const { createDispatch } = await import('../public/traffic-ext/dispatch.js');
const { chainOf, trail, createService } = await import('../public/traffic-ext/wrecks.js');
const { armOf, openTruck, createProps, BAR, TOP, DROP } = await import('../public/traffic-ext/tow-kit.js');
const { createSolids } = await import('../public/traffic-ext/moving-solids.js');
const { createWear } = await import('../public/traffic-ext/vehicle-wear.js');
const towGeo = M.parkedGeometry('truck_1t', 'tow'), carGeo = M.parkedGeometry('suv_mid', 'amb');

// ---- 길: 동쪽(+x)으로 이어진 두 토막. n: 한 방향 차로 수 ----
const road = (id, u, v, x0, x1, n) => ({ id, u, v, L: x1 - x0, w: n > 1 ? 13 : 7, n, x0, z0: 0, dx0: 1, dz0: 0, dx1: 1, dz1: 0 });
const sample = (e, i, o) => { const s = i[0]; o[0] = e.back ? e.x0 + e.L - s : e.x0 + s; o[1] = 0; o[2] = e.back ? -1 : 1; o[3] = 0; };
const laneCount = e => e.n, laneOffset = (e, i) => 1.6 + 3.2 * i;

{ // 길 잇기: 토막을 넘어 하나의 자로 잰다
  const A = road(0, 1, 2, 0, 200, 2), B = road(1, 2, 3, 200, 400, 2), ch = chainOf(A, { x: 230, z: 3 }, [A, B], sample);
  assert.equal(ch.links.length, 2); const [S, lo, d] = ch.proj(230, 3); assert.ok(Math.abs(S - 230) < .2 && Math.abs(lo - 3) < .01 && Math.abs(d - 3) < .05); const p = ch.at(230, 3); assert.equal(p.e, B); assert.ok(Math.abs(p.s - 30) < 1e-9 && Math.abs(p.z - 3) < 1e-9);
}
{ // 끌리는 축은 늘 같은 거리로 따라온다
  const F = { x: 0, z: 0 }; for (let i = 0; i < 80; i++) { trail(F, 3 + i * .1, i * .05, 2.7); assert.ok(Math.abs(Math.hypot(3 + i * .1 - F.x, i * .05 - F.z) - 2.7) < 1e-9); }
}
{ // 팔: 뒤의 언더리프트 꼭짓점만 움직이고 땅을 뚫지 않는다
  const p = towGeo.attributes.position, arm = armOf(p), low = Math.min(...arm.filter(a => a[2]).map(([i]) => p.getY(i) - DROP)); assert.ok(arm.length > 60 && arm.length < p.count * .1, `${arm.length} of ${p.count}`); assert.ok(low > .03 && low < .15, `down to ${low.toFixed(2)} m`); for (const [i] of arm) assert.ok(p.getZ(i) < -2.9 && p.getY(i) < 1.1);
}
{ // 고깔은 차에 치이면 밀려나 눕는다
  const s = new THREE.Scene(), P = createProps(three, s, new THREE.MeshBasicMaterial(), 3); P.at(0, 0, 0); P.put(0, 0, 0, 0); P.put(1, 5, 0, 0); assert.ok(P.o.visible);
  for (let i = 0; i < 60; i++) P.step(1 / 30, { x: 0, z: -2 + i * .3, fx: 0, fz: 1, half: 2.3, wide: .9, v: 9 }); assert.ok(P.cones[0].z > 3 && P.cones[0].tip > 1.4 && P.cones[1].tip === 0); const q = P.o.geometry.attributes.position.array; assert.ok(q.every(Number.isFinite));
  P.take(0); P.take(1); assert.ok(!P.o.visible); P.cable([0, 1, 0], [0, .4, 3]); assert.ok(P.o.visible); P.cable(null); assert.ok(!P.o.visible); P.dispose(); assert.equal(s.children.length, 0);
}

// ---- 현장 ----
const DT = 1 / 20;
async function scene({ lanes = 2, cars = [], mine = null, parked = null, fire = null, tows = 2, police = 2, wall = null, ambient = 0 }) {
  const world = new THREE.Scene(), roads = [road(0, 1, 2, -700, 0, lanes), road(1, 2, 3, 0, 700, lanes)], agents = [], said = [], mat = new THREE.MeshBasicMaterial();
  const pool = (geo, n) => { const g = geo.clone(); g.setAttribute('aSig', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); const im = new THREE.InstancedMesh(g, mat, n); im.setColorAt(0, new THREE.Color(1, 1, 1)); im.rIM = im; im.sigA = new Float32Array(n); im.wR = .4; im.wB = 2.75; return im; };
  const towIm = pool(towGeo, 4), carIm = pool(carGeo, 16);
  const add = (kind, im, slot, o) => { const ag = { kind, im, slot, active: false, motion: new Float64Array(16), len: 4.7, wid: 1.85, lane: lanes - 1, lo: laneOffset(null, lanes - 1), ...o }; agents.push(ag); return ag; };
  const pose = a => { const m = a.motion; m[4] = a.edge.x0 + m[0]; m[6] = a.lo; m[7] = 1; m[8] = 0; m[9] = Math.PI / 2; };
  for (let i = 0; i < police; i++) add('police', carIm, i, { police: true });
  for (let i = 0; i < tows; i++) add('tow', towIm, i, { len: 7.6, wid: 2.4 });
  const engine = fire && add('firetruck', carIm, 3, { len: 8.4, wid: 2.5 });
  const others = Array.from({ length: ambient }, (_, i) => { const a = add('car', carIm, 8 + i, { active: true, edge: roads[0] }); a.motion[0] = 480 - i * 40; pose(a); return a; });
  const st = { mode: 'walk', pos: { x: 10, y: 0, z: 14 }, car: { pos: { x: 900, y: 0, z: 0 }, yaw: 0, speed: 0 } }, G = globalThis.__game = { avatar, ensureAvatar: async () => avatar, scene: world, st, traffic: { parked: [] }, fleet: { currentSpec: { kind: 'car', length: 4.6, width: 1.85, wheelbase: 2.7, height: 1.45 }, root: new THREE.Object3D() } };
  const W = globalThis.__koopWear = createWear(), wreckOf = ag => { ag.condition = 0; W.traffic(ag, { kind: 'car', height: 1.45 }); const r = W.recs.get(ag); r.wrecked = true; return r; };
  const broken = cars.map((q, i) => { const a = add('car', carIm, 4 + i, { active: true, edge: roads[1], condition: 0 }); const m = a.motion; m[0] = q.x; m[4] = q.x; m[6] = q.z; m[9] = q.yaw ?? Math.PI / 2; m[7] = Math.sin(m[9]); m[8] = Math.cos(m[9]); wreckOf(a); return a; });
  if (parked) { const a = { kind: 'parked', im: carIm, slot: 7, parked: true, bay: 'b1', bayKey: 'k1', motion: new Float64Array(16), len: 4.7, wid: 1.85 }; const m = a.motion; m[4] = parked.x; m[6] = parked.z; m[9] = parked.yaw; m[7] = Math.sin(m[9]); m[8] = Math.cos(m[9]); G.traffic.parked.push(a); wreckOf(a); broken.push(a); }
  if (mine) Object.assign(st.car, { pos: { x: mine.x, y: 0, z: mine.z }, yaw: mine.yaw - Math.PI, wrecked: true });
  const kept = new Map(), keep = W.keep; W.keep = (id, on) => { kept.set(id, on); keep(id, on); }; let burning = !!fire; W.fires = () => burning ? [{ id: broken[0], x: fire.x, y: 0, z: fire.z, strength: 1, length: 4.6 }] : [];
  const veiled = new Set(), coll = { push: p => wall ? wall(p) : false, solids: createSolids() }, surf = (x, z, y = 0) => Math.max(0, coll.solids.top(x, z, y + 3.2)); // 끌리는 차의 단단한 몸도 땅 높이에 잡힌다
  const D = createDispatch({
    THREE: three, scene: world, st, agents, sample, laneCount, laneOffset, eachNear: (x, z, f) => roads.forEach(f), surf, ground: () => 0, ready: () => true, closed: () => true, coll,
    unseen: (x, z) => Math.hypot(x - st.pos.x, z - st.pos.z) > 90, canRetire: a => Math.hypot(a.motion[4] - st.pos.x, a.motion[6] - st.pos.z) > 90, rider: () => null, barNow() {},
    spawnAgent(a, px, pz, n, _, __, [e, s]) { a.active = true; a.edge = e; a.motion.fill(0); a.motion[0] = s; a.lane = lanes - 1; a.lo = laneOffset(e, lanes - 1); a.spawnN = (a.spawnN || 0) + 1; pose(a); },
  });
  const S = createService({ THREE: three, scene: world, st, dispatch: D, toast: t => said.push(t), G: () => G, agents, sample, laneCount, laneOffset, eachNear: (x, z, f) => roads.forEach(f), surf, unseen: (x, z) => Math.hypot(x - st.pos.x, z - st.pos.z) > 90, canRetire: a => Math.hypot(a.motion[4] - st.pos.x, a.motion[6] - st.pos.z) > 90, coll, veil: (a, on) => { a.veil = on; on ? veiled.add(a) : veiled.delete(a); }, night: () => 0 });
  D.add(S); let now = 0, obs = [];
  // 단순한 교통: 제 차로로 달리고, 앞의 장애물과 선 차에 멈춘다
  const move = a => {
    const m = a.motion; if (!a.active || a.condition === 0) return; if (m[2] > 0) { m[2] -= DT; m[1] = 0; return; }
    const e = a.edge; let want = a.em?.on === e && a.em.lane >= 0 ? a.em.lane : a.em ? lanes - 1 : a.otE === e ? a.otL : a.lane; if (want !== a.lane && !(a.swT > 0)) a.lane = want;
    let v = Math.min(12, m[1] + 2 * DT); if (a.em) v = D.speed(a, e, m[0], v);
    // 한 차로 길에서는 마주 오는 쪽으로 비켜 지난다
    const wide = lanes < 2 && !a.em && (e === roads[1] ? m[4] < 80 : m[4] > 15), goal = wide ? -1.7 : laneOffset(e, a.lane);
    const block = (x, z, r, h = r) => { const d = x - m[4]; return d > 0 && d < a.len / 2 + h + 6 && Math.abs(z - goal) < a.wid / 2 + r; }; if (obs.some(o => o[5] !== a && !(a.em) && block(o[0], o[2], o[3])) || agents.some(b => b !== a && b.active && b.motion[2] > 0 && !a.em && block(b.motion[4], b.motion[6], b.wid / 2, b.len / 2))) v = 0;
    m[1] = v; m[0] += v * DT; a.lo += Math.max(-1.2 * DT, Math.min(1.2 * DT, goal - a.lo)); if (m[0] > e.L) { if (e === roads[1]) { a.active = false; return; } m[0] -= e.L; a.edge = roads[1]; } pose(a);
  };
  const T = {
    S, D, W, G, st, said, broken, agents, kept, veiled, world, others, obs: () => obs, now: () => now, douse() { burning = false; },
    async tick(n = 1, each) { for (let i = 0; i < n; i++) { now += DT; obs = []; D.frame(DT, now, st.pos.x, st.pos.z, (...a) => obs.push(a)); for (const a of agents) { if (a.respawn === 1) { a.respawn = 0; a.active = false; } move(a); } each?.(); if (i % 20 === 0) await new Promise(f => setImmediate(f)); } },
    async until(f, max = 200, each) { const t = now; while (!f() && now - t < max) await T.tick(1, each); assert.ok(f(), `within ${max} s: ${f}; phase ${JSON.stringify({ police: S.scene?.police?.state, tow: S.scene?.tow?.run?.state, stats: S.stats, why: D.why, ended: D.stats.ended })}`); return now - t; },
    end() { S.dispose(); D.dispose(); assert.equal(alive, 0, 'bodies are given back'); assert.deepEqual(world.children.map(o => o.name), [], 'nothing left in the scene'); },
  };
  if (engine) T.engine = engine; return T;
}
const cornersOf = (x, z, yaw, h, w) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [x + Math.sin(yaw) * h * a + Math.cos(yaw) * w * b, z + Math.cos(yaw) * h * a - Math.sin(yaw) * w * b]);

{ // 비스듬히 선 순찰차는 차로 가운데까지 굴러가 선 다음에 막는다
  const T = await scene({ lanes: 2, cars: [{ x: 60, z: 4.8 }] }), call = T.D.call; T.D.call = o => call(o.kind === 'police' ? { ...o, onStop: r => { r.ag.lo -= 1.2; r.ag.motion[6] -= 1.2; o.onStop(r); } } : o);
  await T.until(() => T.S.scene?.shut); const m = T.S.scene.police.ag.motion; assert.ok(Math.abs(m[6] - 4.8) < .1, 'in the middle of its lane: ' + m[6].toFixed(2)); assert.ok(60 - m[4] > 8, 'and still short of the wreck'); T.end();
}
for (const [name, lanes, car] of [['two lanes', 2, { x: 60, z: 4.8 }], ['one lane', 1, { x: 60, z: 1.6 }], ['turned across', 2, { x: 60, z: 4.4, yaw: Math.PI / 2 + .7 }], ['facing back', 2, { x: 60, z: 4.8, yaw: -Math.PI / 2 }]]) {
  const T = await scene({ lanes, cars: [car], ambient: 3 }), { S } = T, w = T.broken[0], asked = [], call = T.D.call; T.D.call = o => (asked.push(o), call(o)); await T.tick(20); assert.equal(S.stats.scenes, 0, 'not in the first second');
  await T.until(() => S.scene?.police?.state === 'there'); const p = S.scene.police.ag; assert.ok(p.motion[4] < w.motion[4] - 6 && p.motion[4] > w.motion[4] - 25, name + ': stops behind it'); assert.ok(Math.abs(p.motion[6] - laneOffset(null, lanes - 1)) < .6, 'in the same lane'); assert.equal(T.kept.get(w), true);
  assert.ok(S.scene.tow, 'the tow truck is called at once'); await T.until(() => S.scene.shutAt, 200, () => assert.ok(S.scene.shutAt || !S.scene.hold, 'it waits for the closed lane')); assert.ok(S.stats.cones >= 6); assert.equal(alive, 2); assert.ok(T.said.some(t => t.includes('경찰')));
  for (const q of S.props.cones.filter(c => c.on)) assert.ok(q.z > -.5 && q.z < lanes * 3.2 + 1.5, 'cones on the road ' + q.z.toFixed(1)); assert.ok(T.obs().some(o => o[0] < p.motion[4]), 'traffic behind is told');
  let hit = 0, near = Infinity, seized = false, job; const box = (x, z, yaw) => cornersOf(x, z, yaw, 2.35, .92);
  await T.until(() => S.scene.tow?.run.state === 'there', 120); job = S.scene.tow; const tow = job.run.ag;
  await T.until(() => job.loaded || job.end, 260, () => { if (job.held || job.end) return; const m = tow.motion, d = box(w.motion[4], w.motion[6], w.motion[9]).map(([x, z]) => [(x - m[4]) * m[7] + (z - m[6]) * m[8], (x - m[4]) * m[8] - (z - m[6]) * m[7]]); if (d.some(([a, s]) => a > -3.4 && a < 3.6 && Math.abs(s) < 1.15)) hit++; near = Math.min(near, Math.hypot(w.motion[4] - m[4], w.motion[6] - m[6])); });
  assert.ok(job.loaded, name + ': loaded ' + JSON.stringify(T.D.stats)); assert.equal(hit, 0, name + ': the truck does not drive through the wreck'); assert.ok(tow.motion[4] > w.motion[4], 'the truck is in front of it');
  assert.ok(w.active && w.towed && w.edge === tow.edge && w.motion[0] < tow.motion[0], 'drawn in its own slot, right behind the truck'); assert.ok(T.veiled.has(tow)); assert.ok(w.motion.every(Number.isFinite) && Math.abs(w.motion[10]) > .1, 'tilted');
  { const e = tow.edge, back = { ...e, back: true }; for (const q of ['police', 'tow']) { const o = asked.find(a => a.kind === q), at = 60 - e.x0 - o.along; assert.ok(o.side(e, at) && !o.side(back, e.L - at), q + ' stays on its side of the road'); } }
  { const gap = job.nose * Math.cos(job.w.yaw - tow.motion[9]); assert.ok(gap > .9, name + ': the hooked end faces the truck ' + gap.toFixed(2)); const m = tow.motion; assert.ok(Math.abs(Math.hypot(job.N.x - m[4], job.N.z - m[6]) - (-BAR + job.out)) < .05, 'axle on the bar'); assert.ok(job.w.y > .1 && job.w.y < .3, 'one end is up, the car stays on the ground: ' + job.w.y.toFixed(2)); }
  await T.until(() => S.hauls.length, 5); await T.until(() => S.hauls.length === 0, 120); assert.equal(S.stats.towed, 1); assert.ok(!tow.active && !T.veiled.size); assert.ok(!w.active && !w.towed && !T.W.recs.has(w), 'gone with the truck'); assert.ok(T.said.at(-1).includes('끌고 떠납니다'));
  await T.until(() => !S.scene, 100); assert.ok(p.motion[2] < 1 && !p.em, 'the patrol car drives on'); assert.equal(S.stats.failed, 0); assert.equal(alive, 0); T.end(); console.log('  ok', name, Math.round(T.now()) + ' s');
}
{ // 불타는 차: 순찰차는 소방차를 먼저 보내고, 불이 꺼지고 소방차가 떠난 뒤에야 견인차가 일을 시작한다
  const T = await scene({ cars: [{ x: 60, z: 4.8 }], fire: { x: 60, z: 4.8 } }), { S } = T; await T.tick(20 * 12); assert.ok(S.scene && !S.scene.police, 'the fire engine first');
  const run = T.D.call({ kind: 'firetruck', x: 60, z: 4.8, along: 15, min: 9 }); assert.ok(run, T.D.why); await T.until(() => S.scene.shutAt, 200); assert.equal(run.state, 'there'); const e = run.ag.motion, p = S.scene.police.ag.motion; assert.ok(p[4] < e[4] - 5, 'behind the engine');
  const idle = () => S.scene.tow && !S.scene.tow.held && !S.scene.tow.loaded && !S.scene.tow.end; await T.tick(20 * 60); assert.ok(idle(), 'the tow truck waits while it burns'); T.douse(); await T.tick(20 * 8); assert.ok(idle(), 'and while the crew is still there'); run.release(); await T.until(() => S.scene.tow?.held, 90); await T.until(() => S.stats.towed === 1, 300); await T.until(() => !S.scene && !S.hauls.length, 200); T.end(); console.log('  ok burning');
}
{ // 내 차: 끌려가 없어지고, 다시 부르면 놓아준다
  let T = await scene({ mine: { x: 60, z: 4.8, yaw: Math.PI / 2 } }); await T.until(() => T.S.hauls.length, 400); assert.ok(T.said.at(-1).includes('내 차')); assert.equal(T.kept.get('me'), true); await T.until(() => !T.S.hauls.length, 120); assert.ok(T.st.car.pos.y < -1000); assert.equal(T.D.stats.calls, 2, 'one patrol car and one tow truck'); assert.equal(T.kept.get('me'), false); await T.until(() => !T.S.scene, 100); T.end();
  T = await scene({ mine: { x: 60, z: 4.8, yaw: Math.PI / 2 } }); await T.until(() => T.S.hauls.length, 400); T.st.car.wrecked = false; T.st.car.pos.x = 5; T.st.car.pos.z = 12; await T.tick(5); assert.equal(T.S.hauls.length, 0); assert.equal(T.st.car.pos.x, 5, 'the new car is left alone'); T.end(); console.log('  ok my car');
}
{ // 세워 둔 차와, 곁에 부서진 차가 둘일 때
  const T = await scene({ cars: [{ x: 56, z: 4.8 }], parked: { x: 68, z: 7.4, yaw: Math.PI / 2 } }); await T.until(() => T.S.stats.towed === 2, 700); assert.equal(T.S.stats.scenes, 1, 'one scene'); assert.equal(T.G.traffic.parked.length, 0); assert.ok(T.G.traffic.parked.gone.has('k1')); await T.until(() => !T.S.scene && !T.S.hauls.length, 200); T.end(); console.log('  ok two wrecks');
}
{ // 지날 자리가 없거나 견인차가 없으면 놓아주어 예전처럼 치워진다
  let T = await scene({ cars: [{ x: 60, z: 4.8 }], wall: p => p.x > 62 && p.x < 64 }); await T.until(() => T.S.stats.failed === 1, 500); assert.equal(T.kept.get(T.broken[0]), false); await T.until(() => !T.S.scene, 150); T.end();
  T = await scene({ cars: [{ x: 60, z: 4.8 }], police: 0, tows: 1 }); await T.tick(20 * 60); assert.ok(!T.S.stats.towed); T.end();
  T = await scene({ cars: [{ x: 60, z: 4.8 }] }); await T.until(() => T.S.scene?.tow?.lift > .3, 400); T.end(); { const w = T.broken[0]; assert.ok(w.active && !w.towed && !w.motion[10] && w.condition === 0, 'back on its wheels'); } // 걸려 있는 도중에 치워도 남는 것이 없다
  T = await scene({ cars: [{ x: 60, z: 4.8 }] }); await T.until(() => T.S.scene?.shutAt, 200); T.st.pos.x = 900; await T.tick(5); assert.ok(!T.S.scene); T.end(); console.log('  ok given up');
}
console.log('[PASS] crash tow: police and cones, waits for the fire, backs up, hooks, lifts, hauls away, my car, two wrecks, given up');
