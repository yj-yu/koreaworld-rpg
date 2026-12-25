// 경내로 들어가기(public/traffic-ext/drive-in.js, dispatch.js run.enter): 담을 돌아 문 앞에 서고, 모퉁이를 둥글게 돌고, 떠날 때 길로 돌아간다.
// Driving in: round the walls to a spot short of the door, bends without cutting a wall, and back on the road afterwards.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { wayIn, round, trim, lengthOf, SHORT } from '../public/traffic-ext/drive-in.js';
import { createDispatch } from '../public/traffic-ext/dispatch.js';

const whole = it => { let r, n = 0; while (!(r = it.next()).done) n++; return r.value; }, motion = (x, z, yaw = 0) => { const m = new Float64Array(16); m[4] = x; m[6] = z; m[7] = Math.sin(yaw); m[8] = Math.cos(yaw); m[9] = yaw; return m; };
const ctx = wall => ({ agents: [], ground: () => 0, surf: () => 0, coll: { push: (p, r) => wall(p.x, p.z, r) } });

assert.equal(lengthOf([[0, 0], [3, 4], [3, 10]]), 11); assert.deepEqual(trim([[0, 0], [0, 10], [5, 10]], 7), [[0, 0], [0, 8]]);
{ const L = round([[0, 0], [0, 20], [20, 20]]); assert.ok(L.length > 8 && lengthOf(L) < 40 && !L.some(p => Math.hypot(p[0], p[1] - 20) < 1), '모퉁이를 둥글게'); const tight = round([[0, 0], [0, 20], [20, 20]], (x, z) => !(x > 1 && z < 19)); assert.ok(tight.every(([x, z]) => !(x > 1 && z < 19)), '담 모서리를 자르지 않는다'); }
{ // 담 사이의 정문(x 30 둘레)으로 들어간다
  const wall = (x, z, r) => Math.abs(z - 20) < .3 + r && Math.abs(x - 30) > 4 - r && Math.abs(x) < 80, L = whole(wayIn(ctx(wall), { motion: motion(0, 0, Math.PI / 2) }, { x: 0, z: 50 })), e = L.at(-1);
  assert.ok(Math.abs(Math.hypot(e[0], e[1] - 50) - SHORT) < .5, `문 ${Math.hypot(e[0], e[1] - 50).toFixed(1)} m 앞`); assert.ok(L.every(([x, z]) => !wall(x, z, 1))); assert.deepEqual(L[0], [0, 0]);
  assert.equal(whole(wayIn(ctx(wall), { motion: motion(0, 40) }, { x: 0, z: 50 })), null, '이미 가깝다'); assert.equal(whole(wayIn(ctx((x, z) => Math.hypot(x, z) > 6), { motion: motion(0, 0) }, { x: 0, z: 50 })), null, '들어갈 데가 없다');
}
{ // 길에서 벗어나 들어갔다가, 놓아주면 길로
  const road = { id: 0, u: 1, v: 2, L: 200, w: 6, x0: 0, z0: 0, dx0: 1, dz0: 0, dx1: 1, dz1: 0 }, sample = (e, i, o) => { o[0] = e.x0 + i[0]; o[1] = 0; o[2] = 1; o[3] = 0; }, P = { x: 100, y: 0, z: 0 };
  const ag = { kind: 'police', active: true, edge: road, spawnN: 1, len: 4.8, motion: motion(100, 0, Math.PI / 2) }; ag.motion[0] = 100;
  const D = createDispatch({ THREE, scene: new THREE.Scene(), st: { pos: P }, agents: [ag], sample, eachNear: (x, z, f) => f(road), surf: () => 0, ground: () => 0, ready: () => true, closed: () => true, unseen: () => true, canRetire: () => true, rider: () => null, barNow() {}, hide() {}, spawnAgent() {} });
  let there = 0, parked = 0, t = 0; const run = D.adopt(ag, { x: 105, z: 4, reach: 60, siren: false, onStop: () => there++ }); assert.ok(run);
  const step = () => { const m = ag.motion; if (m[2] > 0) m[2] = Math.max(0, m[2] - .05); else { if (ag.yard) D.yard(ag, m, .05); else { m[1] = D.speed(ag, road, m[0], 10); m[0] += m[1] * .05; m[4] = m[0]; m[6] = 0; } } P.x = m[4]; P.z = m[6]; /* 타고 있는 플레이어 */ D.frame(.05, t += .05, P.x, P.z); };
  for (let i = 0; i < 1500 && !there; i++) step(); assert.equal(there, 1);
  const x0 = ag.motion[4]; assert.ok(run.enter([[x0, 0], [x0 + 10, 0], [x0 + 10, 40]], () => parked++)); assert.equal(run.enter([[0, 0], [1, 1]]), false, '두 번 들어가지 않는다');
  for (let i = 0; i < 1500 && !parked; i++) step(); assert.equal(parked, 1); assert.ok(t < 40, `${t.toFixed(0)} s`); assert.equal(run.state, 'there'); assert.ok(Math.hypot(ag.motion[4] - x0 - 10, ag.motion[6] - 40) < .1);
  for (let i = 0; i < 60; i++) step(); assert.ok(Math.abs(ag.motion[6] - 40) < .1, '사람이 내리는 동안 서 있다');
  run.release(); assert.equal(ag.yard, null); for (let i = 0; i < 20; i++) step(); assert.equal(ag.motion[6], 0, '길로'); D.dispose();
}
console.log('drive in ok: gate, bends, no way, enter and leave');
