// 강남역 합류에서 연달아 두 차로를 옮길 때 중간 차로의 차량도 간격 계산에 포함한다.
import assert from 'node:assert/strict';
import { laneNeighbors } from '../public/traffic-ext/autopilot.js';

const car = { width: 1.8, length: 4.6 };
function vehicle(along, lateral, direction = 1, wid = 1.5) {
  const motion = new Float64Array(14);
  motion[1] = 10;
  motion[7] = direction;
  return { x: along, z: lateral, kind: 0, ref: { motion, wid, len: 4 } };
}
function neighbors(target, ...vehicles) {
  const scene = { obs(x, z, radius, visit) { vehicles.forEach(visit); } };
  return laneNeighbors(scene, target, 0, 0, 1, 0, car);
}

for (const side of [1, -1]) {
  const move = 5.56 * side;
  const front = vehicle(15, 5.2 * side), back = vehicle(-12, move);
  const beside = vehicle(0, 2.3 * side), following = vehicle(-4, 2.3 * side);
  const [f, b] = neighbors(move, front, back, beside, following);
  assert.equal(f[2], beside.ref);
  assert.equal(b[2], following.ref);
  assert.ok(f[0] < 0 && b[0] < 0);
  const [clearF, clearB] = neighbors(move, front, back, vehicle(1, .4 * side),
    vehicle(1, -2.5 * side), vehicle(1, 8 * side), vehicle(1, 2.3 * side, -1));
  assert.equal(clearF[2], front.ref);
  assert.equal(clearB[2], back.ref);
  assert.equal(neighbors(2.5 * side, beside)[0][2], beside.ref);
  assert.deepEqual(neighbors(2.5 * side, vehicle(0, .2 * side), vehicle(0, -2.5 * side)), [null, null]);
  assert.deepEqual(neighbors(3.8 * side, vehicle(0, 1.6 * side)), [null, null]);
  assert.ok(neighbors(3.81 * side, vehicle(0, 1.6 * side))[0]);
}
console.log('[PASS] Autopilot checks both lanes and nearest front and rear gaps in either direction');
