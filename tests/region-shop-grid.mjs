// The regional worker consumes an ordered list of building and wall IDs.
// One sign at a time takes the linear path over the same building array.
import assert from 'node:assert/strict';
import { openShops } from '../public/app-ext/region-shops.js';
import { pip } from '../src/street-props.js';

function box(x, z, width = 10, depth = 10, k = 2) {
  const x1 = x + width, z1 = z + depth;
  return { k, x0: x, x1, z0: z, z1, pts: [x,z, x1,z, x1,z1, x,z1] };
}
const sign = (x, z, trade = 0) => [x, z, 0, trade, 'shop'];
function compare(buildings, signs, label) {
  const expected = new Set();
  for (const point of signs) {
    for (const id of openShops(buildings, [point], pip)) expected.add(id);
  }
  const actual = openShops(buildings, signs, pip);
  assert.deepEqual(actual, [...expected], label);
  return actual;
}

// Put the fixture in a dense tile, with distant candidates sharing buckets.
function repeated(local, point) {
  const distant = Array.from({ length: 70 }, (_, i) => box(512 + i * 16, -512));
  return compare([...local, ...distant], Array(20).fill(point), 'boundary or tie');
}
assert.deepEqual(repeated([box(-10, -10), box(-10, -10)], sign(-5, -9)), [0, .001]);
assert.deepEqual(repeated([box(-11, 0), box(1, 0)], sign(0, 5)), [1]);
assert.deepEqual(repeated([box(-12, 0)], sign(0, 5)), [], 'strict two metre limit');
assert.deepEqual(repeated([box(-12, 0)], sign(-.001, 5)), [0, .002]);
assert.deepEqual(repeated([box(22, 0)], sign(33, 4)), [0, .002]);
assert.deepEqual(repeated([box(22, 0)], sign(33, 4, 6)), []);
assert.deepEqual(repeated([box(22, 0, 10, 10, 5)], sign(33, 4)), []);

// Door clearance is tested at the wall midpoint, potentially several
// buckets from both the original sign and the other side of a cell edge.
const longHall = box(-100, 34, 206);
assert.deepEqual(repeated([longHall], sign(-99, 34.1)), [0, .001]);
assert.deepEqual(repeated([longHall, box(1, 28, 4, 1)], sign(-99, 34.1)), [0]);
assert.deepEqual(repeated([box(-850, 30, 1700)], sign(771, 30.1)), [0, .001]);
const huge = Array.from({ length: 80 }, () => box(-900, -900, 1800, 1800));
assert.deepEqual(compare(huge, Array(80).fill(sign(0, 0)), 'overlap fallback'), [0, .001]);

// Deterministic mixed footprints, trades, orientations and off-tile points.
let seed = 9121;
const random = n => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) % n);
for (const [ox, oz] of [[-500,-500], [0,0], [-67000,302000], [181500,271500]]) {
  const buildings = Array.from({ length: 700 }, () => {
    const b = box(ox + random(500), oz + random(500), 3 + random(30), 3 + random(22), random(8));
    if (random(3) === 0) b.pts.splice(4, 2);
    if (random(5) === 0) b.pts = b.pts.slice(0, 2).concat(b.pts.slice(0, 2), b.pts.slice(2));
    if (random(7) === 0) {
      const p = [];
      for (let i = b.pts.length - 2; i >= 0; i -= 2) p.push(b.pts[i], b.pts[i + 1]);
      b.pts = p;
    }
    return b;
  });
  const signs = Array.from({ length: 176 }, () => sign(ox - 8 + random(516), oz - 8 + random(516), random(7)));
  compare(buildings, signs, 'mixed tile ' + [ox, oz]);
}

// Count broad-phase work instead of gating CI on device timing.
const buildings = Array.from({ length: 900 }, (_, i) => box((i % 30) * 16, Math.floor(i / 30) * 16));
const signs = buildings.slice(0, 176).map(b => sign(b.x0 + 5, b.z0 + .1));
let reads = 0;
const counted = buildings.map(b => ({ ...b, get x0() { reads++; return b.x0; } }));
const out = openShops(counted, signs, pip);
const indexed = reads;
reads = 0;
const linear = signs.flatMap(s => openShops(counted, [s], pip));
assert.deepEqual(out, linear);
assert.equal(out.length, signs.length * 2);
assert.ok(indexed < reads / 10, 'dense tile should avoid most bounds checks');
console.log('[PASS] regional shop grid, x0 reads on dense tile:', reads, 'to', indexed);
