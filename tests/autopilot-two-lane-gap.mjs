// 강남역 합류에서 연달아 두 차로를 옮길 때 중간 차로의 차량도 간격 계산에 포함한다.
import assert from 'node:assert/strict';
import { canRejoinRoad, laneNeighbors, mergeFrontGap, passBeforeTurn } from '../public/traffic-ext/autopilot.js';

// Northbound near Gwanghwamun, an eastbound road passed the distance
// check at a stopped queue. The measured tangent points across the car.
const yaw = Math.atan2(.0132, .9999);
assert.equal(canRejoinRoad(18, 84.79, yaw, [.9691, -.2468]), false);
assert.equal(canRejoinRoad(18, 84.79, yaw, [0, -1]), true);
assert.equal(canRejoinRoad(18, 0, yaw, [0, 1]), false);
assert.equal(canRejoinRoad(12, 100, -Math.PI / 2, [.8, .6]), true);
assert.equal(canRejoinRoad(12, 100.01, -Math.PI / 2, [1, 0]), false);
assert.equal(canRejoinRoad(12, 0, -Math.PI / 2, [.6, .8]), false);

const car = { width: 1.8, length: 4.6 };

// 세종대로 좌회전 대기열로 들어가는 차와 반대 방향의 같은 상황.
// 옆 차로를 45 m 유지하고도 돌아올 곳이 있어야 우회할 수 있다.
for (const [turn, away] of [[1, 1], [2, -1]]) {
  assert.equal(passBeforeTurn(turn, away, 24.5, 0), false);
  assert.equal(passBeforeTurn(turn, -away, 24.5, 0), true);
  assert.equal(passBeforeTurn(turn, away, 70, 0), true);
  assert.equal(passBeforeTurn(turn, away, 70, 10), false);
}
assert.equal(passBeforeTurn(0, 1, 30, 8), true);
assert.equal(mergeFrontGap(11, 2), 15);
assert.equal(mergeFrontGap(11, 12), 1.5);
assert.equal(mergeFrontGap(0, 0), 1.5);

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
