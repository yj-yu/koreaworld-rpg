// Household things in villa lanes (public/props-ext/house-goods.js): collection evenings and hours, what is put out, and that a row of
// things stays on its wall, off the asphalt of streets and out of the middle of a lane. Run: node tests/house-goods.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { houseTimes, eveningOf, dayOf, goodsParts, laneAt, laneWalls, rowOf, GOODS, SIZE, LAST } from '../public/props-ext/house-goods.js';
import { isOut } from '../public/props-ext/night-trash.js';

const SUN = 20807; // Sunday 2026-12-20
assert.equal(new Date(SUN * 864e5).getUTCDay(), 0);
const share = (gu, day, big = true) => { let n = 0; for (let s = 0; s < 3000; s++) if (houseTimes(gu, day, s * 131 + 7, big)) n++; return n / 3000; };
// Mapo: Sunday to Thursday. Gangbuk: Sunday to Friday.
for (let d = 0; d < 7; d++) {
  assert.equal(share('마포구', SUN + d) > 0, d < 5, 'Mapo day ' + d);
  assert.equal(share('강북구', SUN + d) > 0, d < 6, 'Gangbuk day ' + d);
}
assert.ok(share('강북구', SUN) > .48 && share('강북구', SUN) < .62 && share('강북구', SUN, false) < .4, 'not every house, single houses less often');
const JUL = 20654; // Sunday 2026-07-19
for (let s = 0; s < 3000; s++) {
  const t = houseTimes('마포구', SUN, s * 97, true, s % 9), u = houseTimes('마포구', JUL, s * 97, true, s % 9);
  if (t) { assert.ok(t[0] >= 18 && t[0] < 24 && t[1] >= .5 && t[1] < 5.5, 'hours ' + t); for (const h of [6, 9, 13, 17.9]) assert.ok(!isOut(t, h), 'gone by day'); assert.ok(isOut(t, 23.9) && isOut(t, .3)); }
  if (u) assert.ok(u[0] >= 19, 'summer hours of Mapo');
}
// what goes out: always a printed bag, a few things at most, food waste in Mapo in bags
let n = 0, clear = 0;
for (let s = 0; s < 3000; s++) {
  const a = eveningOf(s * 131, true, '마포구'); n += a.length;
  assert.ok(a.length <= 5 && a.some(q => q[0] === GOODS.bag && q[1] === 0) && !a.some(q => q[0] === GOODS.foodBin));
  clear += a.some(q => q[1] === 1);
  for (const q of dayOf(s * 131, true)) assert.ok(q[0] >= GOODS.pot && q[0] <= LAST);
}
assert.ok(n / 3000 < 3.6 && clear > 500, 'moderate ' + n / 3000);
assert.deepEqual(eveningOf(77, true, ''), eveningOf(77, true, ''));

// a house 10 x 8 m, its south wall .6 m from a lane 3.4 m wide
const P = [0, 0, 10, 0, 10, 8, 0, 8], segs = [{ ax: -30, az: 10.3, bx: 40, bz: 10.3, w: 3.4, c: 5 }], walls = laneWalls(P, segs);
assert.equal(walls.length, 1); assert.ok(walls[0][6] === 1 && Math.abs(walls[0][7] - .6) < 1e-9);
assert.equal(laneWalls([...P].reverse(), segs)[0][6], 1, 'either winding');
assert.equal(laneWalls(P, [{ ...segs[0], c: 2 }]).length, 0, 'not on a main road');
let rows = 0;
for (let s = 0; s < 500; s++) for (const dir of [1, -1]) {
  const row = rowOf(walls[0], dir > 0 ? .4 : 9.6, dir, [...eveningOf(s * 7, true, ''), ...dayOf(s * 7, false)], () => 0);
  rows += row.length;
  for (const [part, , x, y, z, , k] of row) {
    const outer = (part === GOODS.broom ? 8 + SIZE[part][1] : z) + SIZE[part][2] * k;
    assert.ok(z > 7.99 && outer < 8.75, 'by the wall ' + part + ' ' + outer);
    assert.ok(x > .1 && x < 9.9 && y === 0);
    assert.ok(12 - outer > 2.3, 'the lane stays open');
  }
  for (let i = 1; i < row.length; i++) assert.ok(Math.abs(row[i][2] - row[i - 1][2]) >= (SIZE[row[i][0]][0] * row[i][6] + SIZE[row[i - 1][0]][0] * row[i - 1][6]), 'things in each other');
}
assert.ok(rows > 1500);
for (const q of rowOf(walls[0], .3, 1, Array(9).fill([GOODS.pot, 0, 1, 0]), () => 0, 1.3)) assert.ok(Math.min(q[2], 10 - q[2]) < 1.3, 'the parking bays of a villa stay open');
assert.ok(laneAt(segs, 5, 8.6)[0] > -1e-9);

// shapes: 10 parts with a light far version, within their stated size
const parts = goodsParts(THREE);
assert.equal(parts.length, LAST - 8);
const tris = parts.map(({ std, far }, i) => {
  std.computeBoundingBox(); const b = std.boundingBox, [half, , deep] = SIZE[i + 9], c = g => (g.index?.count || g.attributes.position.count) / 3;
  assert.ok(b.min.y > -.02 && b.min.y < .03, 'on the ground ' + (i + 9) + ' ' + b.min.y);
  assert.ok(Math.max(-b.min.x, b.max.x) < half + .08, 'length ' + (i + 9)); assert.ok(b.max.z - Math.max(b.min.z, 0) < deep * 2 + .05, 'depth ' + (i + 9));
  assert.deepEqual(Object.keys(std.attributes), ['position', 'normal', 'uv', 'color']);
  assert.ok(c(std) < 750 && c(far) < c(std) / 2 + 1);
  return [c(std), c(far)];
});
console.log('PASS house-goods', { perEvening: +(n / 3000).toFixed(2), tris: tris.join(' | ') });
