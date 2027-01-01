import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createFestivalCore, TOAST_R, DECO_R, PIN_R } from '../public/journey/festival-core.js';
import { FEST_DATA } from '../public/journey/festival-data.js';
import { createTasting, TASTE_R } from '../public/journey/taste-core.js';
import { FOOD_DATA, regionalMeals } from '../public/journey/food-data.js';

const o = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url))).origin;
const toXZ = (lat, lon) => [(lon - o.lon) * o.kx, (o.lat - lat) * o.kz];
const fc = createFestivalCore(FEST_DATA, toXZ);
const food = createTasting({}, FOOD_DATA, toXZ, regionalMeals());
function nearest(sites, x, z, radius) {
  let best = null;
  for (const s of sites) {
    const d = Math.hypot(s.x - x, s.z - z);
    if (d < radius) { best = s; radius = d; }
  }
  return best;
}
const offsets = r => [[0, 0], [r, 0], [-r, 0], [0, -r], [.6 * r, .8 * r], [r - .000001, 0], [0, r + .000001]];
for (const s of food.spots) {
  for (const [dx, dz] of offsets(TASTE_R)) {
    const x = s.x + dx, z = s.z + dz;
    assert.equal(food.near(x, z), nearest(food.spots, x, z, TASTE_R));
  }
}
const pin = ({ id, x, z, icon, name }) => ({ id, x, z, icon, name });
const day = 86400000;
const seen = new Set();
for (let i = 0; i < 366; i++) {
  const now = Date.parse('2026-01-01T00:00:00+09:00') + i * day;
  const active = fc.fests.filter(f => fc.active(f, now));
  assert.deepEqual(fc.activeList(now), active);
  for (const f of active) {
    seen.add(f.id);
    for (const r of [TOAST_R, DECO_R, PIN_R]) {
      for (const [dx, dz] of offsets(r)) {
        const x = f.x + dx, z = f.z + dz;
        assert.equal(fc.nearActive(x, z, now, r), nearest(active, x, z, r));
        const visible = active.filter(p => Math.hypot(x - p.x, z - p.z) < PIN_R);
        assert.deepEqual(fc.nearbyPins(x, z, now), visible.map(pin));
      }
    }
  }
}
assert.equal(seen.size, fc.fests.length);
const midnight = Date.parse('2026-12-29T00:00:00+09:00');
const overlap = createFestivalCore({ fests: [
  ['a', 'A', '*', -1, 0, ['1229', '0102']],
  ['b', 'B', '*', 1, 0, ['1229', '0102']],
] }, (x, z) => [x, z]);
for (const now of [midnight - 1, midnight, midnight + 4 * day, midnight + 5 * day, midnight]) {
  const on = midnight <= now && now < midnight + 5 * day;
  assert.equal(overlap.nearActive(0, 0, now), on ? overlap.fests[0] : null);
  assert.deepEqual(overlap.nearbyPins(0, 0, now), on ? overlap.fests.map(pin) : []);
}

// Idle polls well outside every bounding square should skip both expensive calls.
const RealDate = Date, hypot = Math.hypot;
let dates = 0, distances = 0;
try {
  globalThis.Date = class extends RealDate { constructor(...args) { super(...args); dates++; } };
  Math.hypot = (...args) => { distances++; return hypot(...args); };
  assert.equal(food.near(1e6, 1e6), null);
  assert.equal(fc.nearActive(1e6, 1e6, midnight), null);
  assert.deepEqual(fc.nearbyPins(1e6, 1e6, midnight), []);
  assert.equal(dates, 0);
  assert.equal(distances, 0);
  overlap.nearbyPins(0, 0, midnight);
  assert.equal(dates, 1);
} finally {
  globalThis.Date = RealDate;
  Math.hypot = hypot;
}
console.log('[PASS] proximity boundaries, ties and KST calendar', { festivals: seen.size, food: food.spots.length });
