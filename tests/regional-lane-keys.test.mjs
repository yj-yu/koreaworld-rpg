import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tileWays, uncoveredWays } from '../public/structs/regional-lanes.js';

const road = (pts, c = 4, fl = 0) => ({ c, fl, w: 5, pts });
const reverse = ([x, z, u, v]) => [u, v, x, z];

test('both clipped edges and the final decimetre survive distant positive and negative chunks', () => {
  for (const [tx, tz] of [[-386, 923], [326, -74], [0, 0]]) {
    const x = tx * 500, z = tz * 500;
    const endpoints = [[x, z], [x, z+499.9], [x+499.9, z], [x+499.9, z+499.9],
      [x+499.9, z+500], [x+500, z+499.9], [x+500, z+500]];
    const r = [];
    for (let i = 0; i < endpoints.length; i++) for (let j = i+1; j < endpoints.length; j++) {
      const pts = [...endpoints[i], ...endpoints[j]];
      if (Math.min(pts[0], pts[2]) === x+500 || Math.min(pts[1], pts[3]) === z+500) continue;
      for (const [c, fl] of [[4, 0], [4, 255], [5, 0], [7, 1]]) r.push(road(Float32Array.from(pts), c, fl));
    }
    const duplicates = r.map(({ pts, c, fl }) => road(reverse(pts), c, fl));
    const out = tileWays([{ r }, { r: duplicates }], tx, tz, 500);
    assert.deepEqual(out.map(o => [o.pts, o.c, o.flags]),
      r.map(o => [Array.from(o.pts), o.c, o.fl]));
  }
});

test('world decimetre rounding and nonstandard tile sizes retain distinct endpoints', () => {
  const a = road([-499.95,-5,1,-5]);
  const b = road([-499.96,-5,0,-5]);
  const c = road([-499.94,-5,0,-5]);
  const out = tileWays([{ r: [a,b,c] }], -1,-1,500);
  assert.deepEqual(out.map(o => o.pts), [[-499.95,-5,0,-5], b.pts]);
  // At a larger size (1, 0) and (0, 8192) in decimetres must not alias.
  const r = [road([.1,0,800,400]), road([0,819.2,800,400])];
  assert.deepEqual(tileWays([{r}], 0,0,1000).map(o => o.pts), r.map(o => o.pts));
});

test('the last covered point starts each new approach, including zero and a bend', () => {
  const out = [];
  uncoveredWays({ c: 5, w: 4, flags: 0, pts: [0,0,30,0,30,30] },
    (x, z) => x === 0 || (x >= 21 && z <= 6), out);
  assert.deepEqual(out.map(o => o.pts), [[0,0,21,0], [30,6,30,30]]);
});
