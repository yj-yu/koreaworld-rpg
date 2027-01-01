// Stair towers of villas cover whole windows (scripts/fit-stair-entries.mjs), and nothing stands on their doorstep.
import assert from 'node:assert/strict';
import { halfCovered, onShop, place, TOWER, REACH } from '../scripts/fit-stair-entries.mjs';
import { stairFronts, clearOf } from '../public/props-ext/shop-ac.js';
import { atStairs, stairCells } from '../public/props/alley-pots.js';

// The white house in Haebangchon: a wall of 6.5 m with two windows on each of two floors, the tower in the middle.
const windows = [[-2.63, -.74, 1.75, 3.51], [-2.63, -.74, 4.8, 6.56], [.6, 2.49, 1.75, 3.51], [.6, 2.49, 4.8, 6.56]], ends = [-3.3, 3.16];
assert.ok(halfCovered(windows, 0) > 2, 'it cuts all four');
const [s, sx, sy] = place(windows, ends, 1, 1);
assert.ok(halfCovered(windows, s, sx, sy) < .12, 'whole windows are covered');
assert.ok(Math.abs(s) <= REACH && s - TOWER.half * sx >= ends[0] - .01 && s + TOWER.half * sx <= ends[1] + .01, 'it stays on its wall');
assert.equal(place(windows.map(([a, b, c, d]) => [a - s, b - s, c, d]), ends.map(e => e - s), sx, sy), null, 'a second run changes nothing');
assert.equal(place([[2, 3.4, 1, 2.5]], [-4, 4], 1, 1), null, 'a tower that cuts nothing stays');
const other = place(windows, ends, 1, 1, a => a * s <= 0); // that side is taken
assert.ok(!other || other[0] * s <= 0);

const at = (x, z, yaw) => ({ name: 'villa-stair-entry', count: 1, instanceMatrix: { array: [Math.cos(yaw), 0, -Math.sin(yaw), 0, 0, 1, 0, 0, Math.sin(yaw), 0, Math.cos(yaw), 0, x, 0, z, 1] } });
for (const yaw of [0, 1.1, -2.4]) {
  const tower = at(50, 60, yaw), nx = Math.sin(yaw), nz = Math.cos(yaw), P = (a, o) => ({ x: 50 + a * nz + o * nx, z: 60 - a * nx + o * nz, yaw });
  const front = stairFronts({ children: [tower] }, { x: 0, z: 0 }), cells = stairCells(tower), unit = a => { const p = P(a, .37); return clearOf(front, p.x, p.z, yaw, .48, .2); };
  assert.ok(!unit(0) && !unit(1.9) && unit(2.6), 'an outdoor unit keeps off the step and the tower');
  assert.ok(atStairs(P(0, .55), cells) && atStairs(P(2.5, .55), cells) && !atStairs(P(3.4, .55), cells), 'and so do pots');
  assert.ok(atStairs({ ...P(-3.6, .55), tub: true }, cells) && !atStairs(P(-3.6, .55), cells), 'a tub needs more room');
}
assert.deepEqual(stairFronts({}, { x: 0, z: 0 }), []);
assert.ok(!atStairs({ x: 0, z: 0, yaw: 0 }, stairCells(undefined)));
// A tower in front of a shop board goes. A wall along x from 0 to 9 m with two bays, facing +z.
const front = [[0, 0, 1, 0, 0, 1, 0, 4.2, 4.5, 0, 1, 2]];
assert.ok(onShop(front, [17, 4, 0, 0, 0]) && onShop(front, [17, 10, 0, 0, 0]), 'on the wall or over its end');
assert.ok(!onShop(front, [17, 12, 0, 0, 0]) && !onShop(front, [17, 4, 0, -8, Math.PI]), 'beside it or on the back');
console.log('[stair-entries] ok');
