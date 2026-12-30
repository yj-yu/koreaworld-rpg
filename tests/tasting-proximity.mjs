import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tourMeals } from '../public/journey/tour-catalog.js';
import { FOOD_DATA, regionalMeals } from '../public/journey/food-data.js';
import { createTasting, TASTE_R as R } from '../public/journey/taste-core.js';

const { origin } = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const project = (lat, lon) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];
const real = createTasting({}, FOOD_DATA, project, tourMeals(regionalMeals()));
const fixture = (...points) => createTasting({}, null, (x, z) => [x, z],
  points.map(([x, z], i) => ['test', String(i), x, z, 'dish', '🍚']));

let checks = 0;
function compare(core, x, z) {
  let expected = null, distance = R;
  for (const spot of core.spots) {
    const d = Math.hypot(spot.x - x, spot.z - z);
    if (d < distance) { distance = d; expected = spot; }
  }
  assert.equal(core.near(x, z), expected, 'at ' + x + ', ' + z);
  checks++;
}

// An empty R circle alone is insufficient. A small step can cross its boundary.
for (const sign of [-1, 1]) {
  for (const d of [R, R + 1e-6, 2 * R - 1e-6, 2 * R, 2 * R + 1e-6]) {
    const core = fixture([sign * d, sign * R]);
    for (const x of [0, R, R + 1e-6, R - 1e-6, 0, -R, 2 * R]) {
      compare(core, sign * x, sign * Math.min(R, x));
    }
  }
}
const overlap = fixture([-1, 0], [1, 0], [1, 0], [5000, 2000]);
for (const x of [1, 0, -1, 0, 1, NaN, Infinity, 0]) compare(overlap, x, 0);
compare(overlap, 5000, 2000);
compare(overlap, 0, 0);
compare(fixture(), 0, 0);

// No wall-clock threshold. Count coordinate reads to catch accidental scans,
// including an invalid cache that moves its centre forward on every hit.
const sparse = fixture([3 * R, 0]);
let reads = 0;
Object.defineProperty(sparse.spots[0], 'x', { get() { reads++; return 3 * R; } });
assert.equal(sparse.near(0, 0), null);
const first = reads;
assert.ok(first > 0);
for (let x = 1; x <= R; x++) assert.equal(sparse.near(x, -x), null);
assert.equal(reads, first);
assert.equal(sparse.near(2 * R, 0), null);
assert.equal(sparse.near(2 * R + 1, 0), sparse.spots[0]);

// Traverse every legacy and regional location, with long jumps between towns.
for (const { x, z } of real.spots) {
  for (let i = -4 * R; i <= 4 * R; i += 11) compare(real, x + i, z - i / 2);
  for (const dx of [0, R, R - 1e-6, -R, -R + 1e-6]) compare(real, x + dx, z);
}
assert.deepEqual(real.saved, {});
console.log('Tasting proximity:', real.spots.length, 'spots,', checks, 'oracle checks');
