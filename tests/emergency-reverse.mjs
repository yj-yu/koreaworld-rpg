// 길가로 후진하던 소방차 뒤의 구급차가 잠깐 섰다가 다시 앞으로 나온다.
// node tests/emergency-reverse.mjs
import assert from 'node:assert/strict';
import { createBypass, gap } from '../public/traffic-ext/bypass.js';
import { CELL_SIZE, createObstacleGrid } from '../src/traffic/obstacles.js';
import { createRush } from '../public/traffic-ext/rush.js';
import { laneMin, laneRight, laneOffset } from '../src/traffic/lanes.js';
import { touch } from '../public/traffic-ext/street-contact.js';

const car = (kind, x, state, tx = 1) => ({
  kind, edge: { L: 100, tx }, lo: 0, lane: 0, len: 4.7, wid: 1.85, active: true, em: { state },
  motion: [tx > 0 ? x : 100 - x, 0, 0, 0, x, 0, 0, tx, 0, tx * Math.PI / 2, 0, 0],
});
function straight(ag, dir, steps) {
  const tx = ag.motion[7];
  return Array.from({ length: steps + 1 }, (_, i) => ({
    x: ag.motion[4] + tx * dir * i * .3, z: ag.motion[6], tx, tz: 0, d: dir, w: false,
  }));
}
function street(agents) {
  return createBypass({
    agents, st: { mode: 'other' }, surf: () => 0,
    laneMin: () => -3, laneRight: () => 3, laneCount: () => 1, laneOffset: () => 0,
    sample(e, m, out) { out[0] = e.tx > 0 ? m[0] : e.L - m[0]; out[1] = 0; out[2] = e.tx; out[3] = 0; },
  });
}
function exercise({ parked = false, clear = false, dir = -1, dt = .05 } = {}) {
  const engine = car('firetruck', 50, 'drive');
  const amb = car('ambulance', 50 + dir * 10.4, parked ? 'there' : 'drive');
  const by = street([engine, amb]);
  // 주차 경로를 찾은 시점에는 끝점에서 두 차 사이에 30 cm가 남는다.
  const path = straight(engine, dir, 18);
  by.follow({ ag: engine, state: 'drive' }, path);
  let nearest = Infinity;
  for (let tick = 0; tick < Math.ceil(10 / dt); tick++) {
    // 구급차가 0.5초 동안 천천히 앞으로 움직인 뒤 선다.
    const time = tick * dt;
    if (!parked && dir < 0 && time >= 3.4 && time < 3.9) {
      amb.motion[1] = 1;
      amb.motion[0] += dt;
      amb.motion[4] = amb.motion[0];
    } else amb.motion[1] = 0;
    if (clear && time >= 5) amb.active = false;
    engine.yard?.drive(engine, engine.motion, dt);
    if (amb.active) nearest = Math.min(nearest, gap(engine.motion[4], 0, 1, 0, 4.7, 1.85, amb.motion[4], 0, 1, 0, 4.7, 1.85));
  }
  assert.ok(nearest >= 0, '두 출동 차량의 차체가 겹쳤다 ' + nearest);
  assert.equal(engine.yard, null, '주차 시도가 끝나야 한다');
  if (clear || parked || dir > 0) assert.equal(engine.motion[4], path.at(-1).x);
  else assert.ok(engine.motion[4] < 50 && engine.motion[4] > path.at(-1).x);
}
// 대원이 내린 뒤 서로 등을 진 두 구급차가 한 빈자리로 후진한다.
// 각각의 경로는 상대가 서 있을 때 30 cm를 남기지만 동시에 움직이면 겹친다.
function bothReverse(dt, swap) {
  const a = car('ambulance', 40, 'there', -1);
  const b = car('ambulance', 51.3, 'there');
  const agents = swap ? [b, a] : [a, b], by = street(agents);
  for (const ag of agents) by.follow({ ag, state: 'there' }, straight(ag, -1, 21));
  let nearest = Infinity;
  for (let tick = 0; tick < Math.ceil(10 / dt); tick++) {
    for (const ag of agents) {
      ag.yard?.drive(ag, ag.motion, dt);
      nearest = Math.min(nearest, gap(a.motion[4], 0, -1, 0, a.len, a.wid, b.motion[4], 0, 1, 0, b.len, b.wid));
    }
  }
  assert.ok(nearest >= 0, '동시에 후진하는 구급차가 겹쳤다 ' + nearest);
  assert.ok(a.motion[4] > 40 && b.motion[4] < 51.3);
  for (const ag of agents) assert.equal(ag.yard, null);
}
// 앞차가 이미 벗어난 경로점으로 뒤차와의 거리를 재면 3 cm 전진하고 다시 막힌다.
function pullAway(dt) {
  const a = car('ambulance', 50, 'there'), b = car('ambulance', 45.26, 'there');
  const path = straight(a, 1, 10);
  street([a, b]).follow({ ag: a, state: 'there' }, path);
  for (let t = 0; t < 6; t += dt) a.yard?.drive(a, a.motion, dt);
  assert.equal(a.motion[4], path.at(-1).x, '뒤차에서 멀어질 수 있어야 한다');
}
// 비스듬히 멈춘 채 다시 주차를 시도할 때, 출발 전에 차도 방향으로 돌면 옆차와 겹친다.
function retry(dt) {
  const a = car('ambulance', 40, 'there'), b = car('ambulance', 43.082, 'there');
  const path = straight(a, 1, 10), m = a.motion;
  m[7] = Math.cos(.148); m[8] = -Math.sin(.148); m[9] += .148;
  b.motion[6] = 1.804;
  const clearance = () => gap(m[4], m[6], m[7], m[8], a.len, a.wid, b.motion[4], b.motion[6], 1, 0, b.len, b.wid);
  const start = clearance();
  assert.ok(start > 0);
  street([a, b]).follow({ ag: a, state: 'there' }, path);
  for (let t = 0; t < 1; t += dt) a.yard.drive(a, m, dt);
  assert.ok(clearance() >= start - 1e-6, '정지한 차가 제자리에서 돌았다');
  b.active = false;
  for (let t = 0; t < 5; t += dt) a.yard?.drive(a, m, dt);
  assert.equal(m[4], path.at(-1).x);
}
for (const dt of [.1, .05, 1 / 30, 1 / 60, 1 / 120]) {
  exercise({ dt });
  exercise({ dt, clear: true });
  exercise({ dt, parked: true });
  exercise({ dt, dir: 1 });
  bothReverse(dt, false);
  bothReverse(dt, true);
  pullAway(dt);
  retry(dt);
}
console.log('[PASS] emergency reverse clearance');

// An emergency vehicle backs up, or an oncoming driver reverses to make way.
// 긴급차가 후진하거나 마주 오던 차가 양보할 때도 뒤에 있는 사람과 부딪히지 않는다.

function scenario(hz, scene, give = false) {
  const dt = 1 / hz, grid = createObstacleGrid(), edge = { L: 120, c: 2, w: 14 };
  const fx = .6, fz = .8, s0 = 60;
  // The fire engine's rear and the walker are in adjacent obstacle cells.
  const point = (s, l = 0) => ({ x: 2.68 + (s - s0) * fx - l * fz, z: 3.79 + (s - s0) * fz + l * fx });
  const vehicle = (s, truck, dir = 1) => ({
    edge, active: true, lo: 0, len: truck ? 8.6 : 4.7, wid: truck ? 2.45 : 1.85,
    motion: [s, 0, 0, 0, point(s).x, 0, point(s).z, dir * fx, dir * fz],
  });
  const car = vehicle(s0, !give), lead = vehicle(s0 + 7.5, give, give ? -1 : 1);
  const hitch = scene === 'towed' || scene === 'otherTow';
  if (hitch) car.len = 8;
  car.ru = !give; car.rhT = 1.3;
  const agents = [car, lead], st = { mode: 'walk', pos: { x: 100, y: 0, z: 100 } };
  if (scene === 'rearCar') agents.push(vehicle(s0 - car.len / 2 - 2.7, false));
  if (give) {
    lead.ru = true; lead.rhT = 2; lead._wr = car;
    car._who = 0; car._wr = lead; car.gvT = 0;
  }
  const ctx = {
    agents, st, OB: CELL_SIZE, obAt: grid.at, laneMin: () => -5, laneRight: () => 7,
    sample(_, i, o) { const p = point(i[0]); o[0] = p.x; o[1] = p.z; o[2] = fx; o[3] = fz; },
  };
  const rush = createRush(ctx), by = createBypass(ctx);
  const run = { ag: car, state: 'drive', left: 310, plan: {}, jam: 1.2 };
  if (!give) car.em = run;
  const m = car.motion, h = lead.motion, rear = s0 - car.len / 2;
  const player = scene === 'player', speed = scene === 'cross' ? 1.4 : scene === 'entering' ? 2 : 0;
  const sidewalk = scene === 'adjacent' || scene === 'kerb';
  const coll = { sidewalkAt: () => sidewalk ? .16 : -Infinity };
  const p = { y: scene === 'above' ? 3 : sidewalk ? .16 : 0 };
  const radius = player ? .35 : .32; // walking.js and npc.js
  let contacts = 0, forward;
  for (let i = 0; i < hz * .3; i++) {
    const t = i * dt;
    grid.clear();
    grid.add(h[4], 0, h[6], 0, 0, lead);
    const side = scene === 'adjacent' ? car.wid / 2 + .6 :
      speed ? car.wid / 2 + (scene === 'entering' ? .8 : .49) - t * speed : 0;
    Object.assign(p, point(rear - (scene === 'entering' ? .6 : .38), side));
    if (scene === 'cleared' && i >= hz * .15) Object.assign(p, point(rear - .38, 5));
    if (scene === 'forward') {
      grid.clear(); grid.add(p.x, p.y, p.z, .5, 2, null);
      forward = rush.ahead(car, 10);
      break;
    }
    // wrecks.js marks a towed vehicle twice as kind 1, owned by the tow truck.
    if (hitch) {
      const q = point(rear - .39);
      grid.add(q.x, 0, q.z, .9, 1, scene === 'towed' ? car : lead);
    }
    const person = !hitch && scene !== 'clear' && scene !== 'rearCar';
    if (player) grid.add(p.x, p.y, p.z, .5, 2, null);
    else if (person) grid.walkers([p], 0, 0, 0, t, dt, coll);
    const prev = m[0];
    if (give) rush.give(car, dt);
    else {
      by.watch(run, dt);
      assert.equal(rush.ahead(car, 10), 0, 'forward blocked');
      m[0] -= rush.back(car, edge, dt);
    }
    const v = (m[0] - prev) / dt;
    m[4] = point(m[0]).x; m[6] = point(m[0]).z;
    if (person) {
      const body = { x: m[4], y: 0, z: m[6], fx, fz, hl: car.len / 2, hw: car.wid / 2, vx: v * fx, vz: v * fz };
      if (touch(body, p, radius, dt, fz * speed, -fx * speed)) contacts++;
    }
  }
  return { moved: s0 - m[0], contacts, forward };
}

for (const hz of [20, 30, 60]) {
  assert.equal(scenario(hz, 'forward').forward, 10, 'a walker behind must not stop forward travel');
  assert.equal(scenario(hz, 'towed').moved, scenario(hz, 'clear').moved, 'own tow marker');
  assert.equal(scenario(hz, 'otherTow').moved, 0, 'another truck occupies the space');
  for (const give of [false, true]) {
    const clear = scenario(hz, 'clear', give).moved;
    assert.ok(Math.abs(clear - .3 * (give ? 1.6 : 1.1)) < 1e-8, 'unchanged backing speed');
    assert.equal(scenario(hz, 'rearCar', give).moved, 0, 'a car behind still blocks reversing');
    for (const scene of ['player', 'walker', 'cross', 'entering', 'kerb', 'cleared', 'adjacent', 'above']) {
      const { contacts, moved } = scenario(hz, scene, give);
      const label = [hz, give ? 'give way' : 'respond', scene].join(' ');
      assert.equal(contacts, 0, label);
      if (scene === 'adjacent' || scene === 'above') assert.equal(moved, clear, label);
      if (scene === 'cleared' || scene === 'entering') assert.ok(moved > 0 && moved < clear, label);
    }
  }
}
console.log('[PASS] Backing and yielding around walkers at 20, 30 and 60 Hz');

// A stopped cab on a bidirectional street meets an oncoming car.
// A second car is broadside across its tail. Its centre misses the old
// width-only check even though its nose reaches halfway across the lane.
function crossTraffic(hz, lateral, angle, y, player = false) {
  const dt = 1 / hz, road = { L: 200, w: 12, c: 3, dx0: 1, dz0: 0, dx1: 1, dz1: 0 };
  const car = (s,z,tx,tz,slot,h=0) => ({ slot, active: true, len: 5.035, wid: 1.88,
    edge: road, lo: z, lv: 0, motion: [s,0,0,0,s,h,z,tx,tz,Math.atan2(tx,tz)] });
  const taxi = { ...car(50,0,1,0,1), ru: true, sr: true, wild: true, len: 4.91, wid: 1.86, em: { left: 220 } };
  const front = car(55.12,0,-1,0,2), rear = car(46,lateral,Math.cos(angle),Math.sin(angle),3,y);
  if (Math.abs(Math.cos(angle)) > .1) rear.motion[0] = rear.motion[4] = 45.25;
  const agents = [taxi,front], grid = createObstacleGrid(), st = { mode: player ? 'drive' : 'walk' };
  if (player) {
    rear.len=4.8; rear.wid=2;
    st.car={ yaw: Math.atan2(-rear.motion[7],-rear.motion[8]), pos: { x:rear.motion[4], z:lateral, y }, speed:0 };
  } else agents.push(rear);
  const rush = createRush({
    sample(_, s, out) { out[0]=s[0]; out[1]=0; out[2]=1; out[3]=0; },
    laneMin, laneRight, obAt:grid.at, OB:CELL_SIZE, agents, st,
  });
  const m=taxi.motion, q=rear.motion;
  const free=()=>gap(m[4],m[6],1,0,taxi.len,taxi.wid,q[4],q[6],q[7],q[8],rear.len,rear.wid);
  const start=free();
  let closest=start;
  for(let n=0;n<3*hz;n++){
    grid.clear();
    for(const a of agents)grid.add(a.motion[4],a.motion[5],a.motion[6],0,0,a);
    if(player)grid.add(q[4],y,q[6],0,3,null);
    rush.steer(taxi,road,dt,laneOffset(road,0,taxi.wid,m[0]),false);
    if(rush.ahead(taxi,rush.top(taxi,road))>.1)break;
    m[0]-=rush.back(taxi,road,dt);
    m[4]=m[0];
    closest=Math.min(closest,free());
  }
  return { start, closest, moved:50-m[0] };
}
for(const hz of [20,30,60])for(const player of [false,true]){
  const side=-Math.PI/2;
  const cross=crossTraffic(hz,2.25,side,0,player);
  const separated=crossTraffic(hz,2.25,side,5,player);
  const clear=crossTraffic(hz,4.7,side,0,player);
  const angle=crossTraffic(hz,2.25,-Math.PI*.42,0,player);
  const mirror=crossTraffic(hz,-2.25,Math.PI*.42,0,player);
  for(const q of [angle,mirror]) {
    assert.ok(q.start>.5 && q.moved>.25 && q.closest>=.12, JSON.stringify({hz,player,q}));
    assert.ok(q.moved<clear.moved,'oblique rear corner');
  }
  assert.ok(cross.start>.5&&cross.moved>.25&&cross.closest>=.12,'crossing bumper');
  assert.ok(clear.moved>1&&Math.abs(separated.moved-clear.moved)<.001,'separate deck');
}
