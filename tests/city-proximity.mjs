import assert from 'node:assert/strict';
import { CITY_DATA } from '../public/journey/city-data.js';
import { FOOD_DATA } from '../public/journey/food-data.js';
import { createCityCore } from '../public/journey/city-core.js';

const project = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
const core = createCityCore(CITY_DATA, project, null, FOOD_DATA);
const regions = core.cities.flatMap(c => c.regions.map(p => ({ ...p, c })));
const places = core.cities.flatMap(c => c.spots.concat(c.food).map(p => ({ ...p, c })));

// Independent exhaustive oracle for the two different rules. A spot can
// override a closer centre. A centre can mask a larger neighbouring circle.
function linear(x, z) {
  let winner = null, min = Infinity;
  for (const p of places) {
    const d = (x - p.x) ** 2 + (z - p.z) ** 2;
    if (d < min && d < p.r ** 2) { min = d; winner = p; }
  }
  if (winner) return winner.c;
  for (const p of regions) {
    const d = (x - p.x) ** 2 + (z - p.z) ** 2;
    // Supplemental bus stop circles have no effect outside their 2 km reach.
    if (p.rM === 2000 && d >= p.rM ** 2) continue;
    if (d < min) { min = d; winner = p; }
  }
  if (winner && min < winner.rM ** 2) return winner.c;
  // Only unassigned positions can use the rural office fallback.
  const a = CITY_DATA.townships;
  for (let i = 0; i < a.length; i += 2) {
    const u = Math.floor(a[i + 1] / 256), v = Math.floor(a[i] / 16);
    const radius = (a[i] - 16 * v) * 100;
    if ((v - z) ** 2 + (u - x) ** 2 < radius ** 2) return core.cities[a[i + 1] - 256 * u];
  }
  return null;
}

let checks = 0;
function compare(x, z) {
  assert.equal(core.cityAt(x, z), linear(x, z), 'at ' + x + ', ' + z);
  checks++;
}
for (const p of places.concat(regions)) {
  const r = p.r ?? p.rM;
  compare(p.x, p.z);
  for (const sign of [-1, 1]) for (const epsilon of [-0.001, 0, 0.001]) {
    compare(p.x + sign * (r + epsilon), p.z);
    compare(p.x, p.z + sign * (r + epsilon));
  }
}
let seed = 20261227;
const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32;
for (let i = 0; i < 20000; i++) {
  const x = random() * 656000 - 224000, z = random() * 624000 - 128000;
  compare(x, z);
  if (i < 100) {
    const nearest = CITY_DATA.cities.map(c => {
      const [a, b] = project(c.lat, c.lon);
      return { id: c.id, distance: Math.hypot(x - a, z - b) };
    }).sort((a, b) => a.distance - b.distance)[0];
    assert.equal(core.nearestCentre(x, z).id, nearest.id);
  }
}
const synthetic = createCityCore({ cities: [
  { id: 'A', regions: [[5000, 0, 1]], spots: [['right', 'r', 100, 0]] },
  { id: 'B', regions: [[-5000, 0, 9]], spots: [['left', 'r', -100, 0]] },
] }, (x, z) => [x, z]);
assert.equal(synthetic.cityAt(0, 0).id, 'A', 'spot tie follows input order');
assert.equal(synthetic.cityAt(0, 500), null, 'nearest centre wins before radius check');
assert.equal(synthetic.cityAt(-1, 500).id, 'B');
assert.equal(synthetic.cityAt(NaN, 0), null);
assert.equal(synthetic.cityAt(0, undefined), null);
console.log('[PASS]', checks, 'index comparisons, centre lookup, exact ties and invalid probes');
