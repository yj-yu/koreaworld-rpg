// 상금 레이스: 주행선, 상대 차의 달리기, 규칙과 돈, 연결. Run: node tests/race-rivals.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readLine, project, at, frame, MAP } from '../public/racing/line-math.js';
import { createField, limits, slot, SKILL, HEAD, NEAR } from '../public/racing/rivals.js';
import * as R from '../public/racing/prize-rules.js';
import { createDrive } from '../public/app-ext/fleet-drive.js';
import { setFleetSpecs } from '../src/fleet/specs.js';

const json = p => JSON.parse(fs.readFileSync(p, 'utf8')), specs = setFleetSpecs(json('public/data/world-static.json').fleetSpecs);
const { circuits } = json('public/data/racing-circuits.json'), lines = json('public/data/racing-lines.json');

// 1. 코스마다 줄이 있고, 출발선과 체크포인트를 지나며, 갑자기 꺾이지 않는다
const end = {}; // 코스마다 결승선의 자리
for (const c of circuits) {
  const flat = lines[c.id]; assert.ok(flat?.length > 300 && flat.length % 3 === 0 && flat.every(Number.isFinite), c.id + ' line');
  const T = readLine(flat); let i = 0, s = -1;
  assert.ok(Math.abs(project(T, c.grid.x, c.grid.z, 0).s - HEAD) < 4, c.id + ' starts at the grid');
  for (const [k, p] of c.checkpoints.entries()) { const q = project(T, p.x, p.z, i, 260); assert.ok(q.d < Math.max(12, p.w * .72), `${c.id} checkpoint ${k} on the line (${q.d.toFixed(1)} m)`); assert.ok(q.s > s, 'in order'); s = q.s; i = q.i; }
  end[c.id] = s; assert.ok(T.L - s > 84 && T.L - s < 300, `${c.id} has room to stop (${(T.L - s).toFixed(0)} m)`);
  for (let j = 1; j < T.n; j++) { const g = T.S[j] - T.S[j - 1]; assert.ok(g > 1 && g < 11, `${c.id} gap ${g} at ${j}`); assert.ok(Math.abs(T.K[j]) < 1 / 9, `${c.id} bend at ${j}`); }
}

// 2. 경주: 다섯 대가 서로 겹치지 않고 모두 들어오며, 속도는 그 차가 낼 수 있는 만큼이다
const run = (T, id, o = {}, me = null) => {
  const f = createField(T, specs[id], { w: 14, ...o }); let t = 0, near = Infinity, top = 0;
  while (f.cars.some(c => c.time == null) && t < 400) {
    t += 1 / 30; me?.(t); f.step(1 / 30, t, me?.car);
    for (const a of f.cars) { top = Math.max(top, a.v); for (const b of f.cars) if (a.i < b.i && a.time == null && b.time == null && t > 1) near = Math.min(near, Math.max(Math.abs(a.s - b.s) / 4.6, Math.abs(a.lo - b.lo) / 1.9)); }
  }
  return { f, t, near, top, times: f.cars.map(c => c.time).sort((a, b) => a - b) };
};
for (const c of circuits) for (const id of ['kcar_box', 'sedan_l', 'roadster']) {
  const T = readLine(lines[c.id]), r = run(T, id, { seed: 3, w: c.grid.w, finish: end[c.id] });
  assert.ok(r.times.every(Number.isFinite), `${c.id} ${id} all finish`);
  if (process.env.SHOW) { console.log(c.id, id, r.near.toFixed(2)); continue; }
  assert.ok(r.near > .75, `${c.id} ${id} bodies stay apart (${r.near.toFixed(2)})`);
  { let w = Infinity; for (let k = 0; k < 900; k++) { r.t += 1 / 30; r.f.step(1 / 30, r.t); } for (const a of r.f.cars) { assert.ok(a.v < 1, `${c.id} ${id} stops after the finish`); for (const b of r.f.cars) if (a.i < b.i) w = Math.min(w, Math.abs(a.s - b.s)); } assert.ok(w > 4.8, `${c.id} ${id} parked apart (${w.toFixed(1)} m)`); }
  assert.ok(r.top <= specs[id].boostSpeed * 1.08, 'no faster than the car can go');
  assert.ok(r.times[4] - r.times[0] > 1 && r.times[4] < r.times[0] * 1.15, `${c.id} ${id} a close field`);
}
{ // 앞에서 천천히 가는 플레이어를 들이받지 않고 비켜 간다. 플레이어가 멀리 떨어져도 상대의 기록은 그대로다
  const T = readLine(lines['teheran-sprint']), me = t => { me.car.s = 60 + t * 9; }; me.car = { s: 60, lo: 0, v: 9 }; let hit = Infinity;
  const f = createField(T, specs.sedan_c, { seed: 5 }); for (let t = 0; t < 60; t += 1 / 30) { me(t); f.step(1 / 30, t, me.car); for (const c of f.cars) hit = Math.min(hit, Math.max(Math.abs(c.s - me.car.s) / 4.6, Math.abs(c.lo - me.car.lo) / 1.9)); }
  assert.ok(hit > .9, 'rivals pass a slow player without touching (' + hit.toFixed(2) + ')'); assert.ok(f.cars.every(c => c.s > me.car.s), 'and get past');
  const alone = run(T, 'sedan_c', { seed: 5 }).times, far = t => {}; far.car = { s: 5, lo: 0, v: 0 }; assert.deepEqual(run(T, 'sedan_c', { seed: 5 }, far).times, alone, 'no rubber band');
}
{ // 같은 차를 실제 운전 모형으로 곧은 길에서 몰면 이길 수 있고, 차이는 작다
  const T = readLine(lines['teheran-sprint']), best = run(T, 'sedan_c', { seed: 1, finish: end['teheran-sprint'] }).times[0], spec = specs.sedan_c, dr = createDrive(), c = { yaw: 0, speed: 0, drift: 0, steer: 0 }, p = {}, q0 = at(T, slot(5, 14)[0], {}), pos = { x: q0.x, z: q0.z }; let t = 0, nitro = 1, h = 0; c.yaw = Math.atan2(-q0.tx, -q0.tz);
  for (; t < 200; t += 1 / 60) {
    const q = project(T, pos.x, pos.z, h); h = q.i; if (q.s >= end['teheran-sprint'] - NEAR) break; at(T, q.s + 10 + c.speed * .3, p, h);
    const a = Math.atan2(-(p.x - pos.x), -(p.z - pos.z)) - c.yaw, e = Math.atan2(Math.sin(a), Math.cos(a)), boost = nitro > .05; nitro = Math.min(1, nitro + (boost ? -.24 : .14) / 60);
    const m = dr.step(c, spec, { acc: 1, brk: 0, rev: 0, steer: Math.max(-1, Math.min(1, e * 4)), hand: false, boost, slope: 0, mu: 1, roll: 0, wrecked: false, air: false, vmax: boost ? spec.boostSpeed * 1.08 : spec.maxSpeed, race: true }, 1 / 60); pos.x += m.vx / 60; pos.z += m.vz / 60;
  }
  assert.ok(t < best + 1 && t > best * .85, `a good driver can win narrowly: ${t.toFixed(1)} s against ${best.toFixed(1)} s`);
}
assert.ok(SKILL.length === R.RIVALS && limits(specs.sedan_l).lat > limits(specs.truck_1t).lat);

// 3. 규칙: 차급, 상금은 코스마다 하루 한 번, 첫 우승은 급마다 한 번, 수리비는 내 차만
{
  for (const [k, c] of Object.entries(R.CLASSES)) { assert.ok(specs[c.rival], k); for (const id of c.cars) { assert.ok(specs[id], id); assert.equal(R.classOf(id), k); } assert.ok(c.prize[0] > c.prize[1] && c.prize[1] > c.prize[2] && c.prize[2] > 0 && c.prize[0] > c.fee); }
  assert.equal(R.entry('scooter_125'), null); assert.equal(R.entry('roadster', true).key, 'lent');
  const e = R.entry('sedan_c'), b = R.book(null, 4); assert.deepEqual(R.settle(b, e, 'a', 0), { prize: 0, first: 0 }); assert.equal(R.taken(b, 'a'), false, 'a lost race may be tried again');
  assert.deepEqual(R.settle(b, e, 'a', 1), { prize: 33000, first: 30000 }); assert.ok(R.taken(b, 'a') && !R.taken(b, 'b'));
  const n = R.book(b, 5); assert.equal(R.taken(n, 'a'), false); assert.equal(R.settle(n, e, 'a', 1).first, 0, 'the first win pays once');
  assert.deepEqual(R.book({ day: 'x' }, 2), { day: 2, paid: [], won: [] });
  assert.equal(R.repair(e, 0), 40000); assert.equal(R.repair(e, NaN), 0); assert.equal(R.repair(R.entry('roadster', true), 10), 0);
  // 늘 이겨도 하루에 받을 수 있는 돈이 코스 수로 묶인다
  assert.ok(circuits.length * (R.CLASSES.sport.prize[0] - R.CLASSES.sport.fee) / (circuits.length * 3.5 / 60) < 620000, 'an unbeaten driver stays under about 600,000 won an hour');
}

// 고르는 화면의 지도: 코스마다 그림과 길이 있고, 길은 출발선에서 결승선까지 코스를 따라간다
{
  const maps = json('public/data/racing-maps.json');
  for (const c of circuits) {
    const m = maps[c.id], P = Array.from({ length: m.length / 2 }, (_, i) => [m[i * 2], m[i * 2 + 1]]), end = c.checkpoints.at(-1), F = frame(P);
    const off = (x, z) => Math.min(...P.slice(1).map(([bx, bz], i) => { const [ax, az] = P[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z); }));
    assert.ok(Math.hypot(P[0][0] - c.grid.x, P[0][1] - c.grid.z) < 45 && Math.hypot(P.at(-1)[0] - end.x, P.at(-1)[1] - end.z) < 20, c.id + ' map ends');
    for (const p of c.checkpoints) assert.ok(off(p.x, p.z) < 25, c.id + ' map leaves the course');
    assert.ok(F.scale > 0 && MAP.w >= 640 && MAP.h >= 280);
    const pic = fs.statSync(`public/racing/maps/${c.id}.webp`).size; assert.ok(pic > 2e4 && pic < 25e4, c.id + ' map picture ' + pic);
  }
}

// 4. 연결: 상대 차와 부딪힌 것은 합의나 신고가 되지 않고, 내 차는 경주에서 터지지 않는다
const src = p => fs.readFileSync(p, 'utf8');
assert.match(src('public/traffic-ext/impacts.js'), /if \(ag\.racing\) return;/); assert.match(src('public/app-ext/fleet-damage.js'), /max\(c\.floor \|\| 0,/); assert.match(src('public/traffic-ext/dispatch.js'), /street: c,/);
console.log('Race rivals: lines on 10 courses, five cars that finish apart, prizes, repairs and wiring passed');
