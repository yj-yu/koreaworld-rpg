// Lane posts between the centre lines before a stop line (public/props-ext/lane-posts.js)
// Run: node tests/lane-posts.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { middleLines } from '../public/npc/crosswalk.js';
import { postRows, postShape, onLine, POST_FROM, POST_STEP, POST_ROW, POST_SHARE } from '../public/props-ext/lane-posts.js';

// eastbound centre line at z = 0 that stops at x = 100, westbound one 0.8 m north of it; stop line of three lanes
const east = [[0, 0, 50, 0, 501, 111], [50, 0, 100, 0, 501, 111]], west = [[104, -.8, 40, -.8, 501, 111], [40, -.8, -20, -.8, 501, 111]], stop = [[101, .3, 101, 10]];
const rows = postRows({ lanes: [...east, ...west], stops: stop }, 1);
assert.equal(rows.length, 1, 'one approach, one row');
const [row] = rows;
assert.ok(row.length >= POST_ROW[0] && row.length <= POST_ROW[1], 'length of a row ' + row.length);
row.forEach(([x, z], i) => { assert.ok(Math.abs(x - (100 - POST_FROM - i * POST_STEP)) < 1e-6, 'spacing'); assert.ok(Math.abs(z + .4) < 1e-6, 'half way between the lines ' + z); });
assert.equal(postRows({ lanes: [...east, ...west], stops: [] }, 1).length, 0, 'no stop line, no row');
assert.equal(postRows({ lanes: [...east, ...west], stops: [[101, .3, 101, 4]] }, 1).length, 0, 'one lane only');
assert.equal(postRows({ lanes: east, stops: stop }, 1).length, 0, 'one line only');
assert.equal(postRows({ lanes: [...east, ...west.map(([a, b, c, d, ...q]) => [a, b - 3, c, d - 3, ...q])], stops: stop }, 1).length, 0, 'a kerbed median between the lines');
assert.equal(postRows({ lanes: [...east, ...west].map(l => [...l.slice(0, 4), 503, 212]), stops: stop }, 1).length, 0, 'lane lines are not centre lines');
// about POST_SHARE of the approaches have one
let n = 0;
for (let k = 0; k < 500; k++) n += postRows({ lanes: [...east, ...west].map(([a, b, c, d, ...q]) => [a + k * 37, b + k * 11, c + k * 37, d + k * 11, ...q]), stops: stop.map(([a, b, c, d]) => [a + k * 37, b + k * 11, c + k * 37, d + k * 11]) }).length;
assert.ok(n > 500 * POST_SHARE * .7 && n < 500 * POST_SHARE * 1.3, 'share ' + n);
// onto the drawn line where the survey is a little off, never across to another street
assert.deepEqual(onLine(5, .8, [[0, 0, 10, 0]]), [5, 0]); assert.equal(onLine(5, 2, [[0, 0, 10, 0]]), null); assert.equal(onLine(5, .8, []), null);
// where the yellow lines are drawn, from the numbers that the road shader reads
const strip = (half, code, bits = 0) => ({ idx: [0, 1, 2, 1, 3, 2], pos: [-half, 0, 0, half, 0, 0, -half, 0, 20, half, 0, 20], uv: [-half / 5, 0, half / 5, 0, -half / 5, 4, half / 5, 4], detail: Array(4).fill(half * 160 + code), col: Array(4).fill([-bits / 4 - .1, 0, 0]).flat() });
const lines = pk => { const it = middleLines(pk); let q; while (!(q = it.next()).done); return [...q.value]; };
const across = pk => { const l = lines(pk); assert.ok(l.length); return l.filter((_, i) => !(i & 1)); };
for (const x of across(strip(9, 0))) assert.ok(Math.abs(x) < 1e-4, 'middle of a two way street ' + x);
for (const x of across(strip(9, 1))) assert.ok(Math.abs(x + 9) < .03, 'left edge of one half ' + x);
for (const x of across(strip(9, 1, 512 * 13))) assert.ok(Math.abs(x + 9 - .6) < 1e-3, 'as far in as the code says ' + x);
assert.equal(lines(strip(3, 0)).length, 0, 'narrow street'); assert.equal(lines(strip(9, 9)).length, 0, 'expressway');
for (const [far, most] of [[false, 260], [true, 40]]) {
  const g = postShape(THREE, far); g.computeBoundingBox();
  assert.ok(Math.abs(g.boundingBox.max.y - .75) < 1e-6 && g.boundingBox.min.y < .001, 'height');
  assert.ok(g.attributes.position.count / 3 <= most, 'triangles ' + g.attributes.position.count / 3);
  for (const k of ['position', 'normal', 'color']) assert.equal(g.attributes[k].itemSize, 3);
}
console.log('lane-posts: PASS');
