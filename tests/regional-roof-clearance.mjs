// Regression for overhangs crossing a wall between the old corner/midpoint probes.
import assert from 'node:assert/strict';
import { gridIndex } from '../src/street-props.js';
import { placeMetalRoofs } from '../src/roof-life.js';

const rect = (x, z, w, d) => [x, z, x + w, z, x + w, z + d, x, z + d];
for (const angle of [0, 0.64, -1.1]) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const building = (P, top, k) => {
    const x = [], z = [], pts = [];
    for (let i = 0; i < P.length; i += 2) {
      x.push(-21003 + c * P[i] - s * P[i + 1]);
      z.push(-80002 + s * P[i] + c * P[i + 1]);
      pts.push(x.at(-1), z.at(-1));
    }
    return { pts, top, k, x0: Math.min(...x), x1: Math.max(...x), z0: Math.min(...z), z1: Math.max(...z) };
  };
  const home = building(rect(-4, -12, 8, 24), 4, 2);
  function width(P, top = 8) {
    const coll = [home, building(P, top, 3)];
    const bAt = gridIndex(coll, b => [b.x0 - .4, b.z0 - .4, b.x1 + .4, b.z1 + .4]);
    const items = placeMetalRoofs({ coll, bAt, H: () => 0 });
    return items.length ? +items[0].s[0].toFixed(3) : 0;
  }
  assert.equal(width(rect(4.4, 3, 5, 3)), 8.6, 'separate walls even with overlapping bounds');
  assert.equal(width(rect(4.1, 3, 5, 3)), 7.9, 'only the overhang intrudes');
  assert.equal(width(rect(3.8, 3, 5, 3)), 0, 'inset still crosses the wall');
  assert.equal(width(rect(3.8, 3, 5, 3), 3.8), 8.6, 'lower neighbour');
  assert.equal(width(rect(-8, 3, 16, 3)), 0, 'both endpoints outside');
  assert.equal(width(rect(-14, -18, 28, 36)), 0, 'enclosing neighbour');
  assert.equal(width([5, 1, 5, 4, 3, 4, 3, 6, 8, 6, 8, 1]), 0, 'concave neighbour');
}
console.log('[PASS] regional-roof-clearance: rotated, inset, low, through, enclosing and concave walls');
