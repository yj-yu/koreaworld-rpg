// The animals of Safari World and Lost Valley: each stands in its own field, off the roads, the water, the rocks and the others, and keeps the hours of the park.
import assert from 'node:assert/strict';
import { FIELDS, SAFARI_REACH } from '../public/countryside/animals/safari/places.js';
import { SPOTS } from '../public/countryside/animals/safari/herd-spots.js';
import { SAFARI_BEASTS, SAFARI_BREEDS, SAFARI_MOVES } from '../public/countryside/animals/safari/species.js';
import { isOut, safariDoing } from '../public/countryside/animals/safari/hours.js';
import { safariHerds } from '../public/countryside/animals/safari/herds.js';
import { spread } from '../scripts/regional-landmarks/everland/spread-herds.mjs';
import { clearOf } from '../scripts/regional-landmarks/everland/safari-layout.mjs';
import { fromRoad, safariRoad, valleyRoad } from '../scripts/regional-landmarks/everland/tour-routes.mjs';

assert.deepEqual(spread(), SPOTS, 'run scripts/regional-landmarks/everland/spread-herds.mjs again');
assert.equal(SPOTS.length, FIELDS.length);
for (const kind of Object.keys(SAFARI_BEASTS)) assert.ok(SAFARI_MOVES[kind] && SAFARI_REACH[kind], kind + ' has no gait or no reach');

const all = [];
FIELDS.forEach(({ part, breed, n, at, r, apart }, k) => {
  const { roam, reach } = SAFARI_BREEDS[breed], road = part === 'safari' ? safariRoad() : valleyRoad(), spots = SPOTS[k];
  assert.equal(spots.length, n, `${breed}: ${spots.length} of ${n} found a place`);
  for (const [x, z] of spots) {
    assert.ok(Math.hypot(x - at[0], z - at[1]) <= r + .1, breed + ' left its field');
    // The far end of its walk, nose included, stays off the vehicle, which is 1.2 m wide to each side.
    assert.ok(fromRoad(road, x, z) - roam - reach * .6 > road.half, `${breed} at ${x}, ${z} walks on the road`);
    assert.ok(clearOf(x, z) >= roam, `${breed} at ${x}, ${z} walks into a rock, a pool or a fence`);
    // The two parts are neighbours: nobody stands on the road of the other one.
    for (const other of [safariRoad(), valleyRoad()]) assert.ok(fromRoad(other, x, z) > roam + 2, breed + ' stands on the road next door');
    for (const o of all) { const d = Math.hypot(o.x - x, o.z - z); assert.ok(d >= (o.k === k ? apart : o.roam + roam), `${breed} and ${o.breed} are ${d.toFixed(1)} m apart`); }
  }
  all.push(...spots.map(([x, z]) => ({ x, z, k, breed, roam })));
});
assert.ok(all.length >= 60 && new Set(all.map(a => a.breed)).size === 15);

// Lions and tigers share no field with anybody they could eat.
const cats = FIELDS.filter(f => /lion|tiger|hyena/i.test(f.breed)); assert.ok(cats.length > 4 && cats.every(f => f.part === 'safari'));

// The herds come out with the visitors and go in for the night.
assert.ok(isOut(12) && !isOut(2));
for (const p of safariHerds()) { assert.ok(p.state(180, 12) && !p.state(180, 2), p.key); assert.ok(p.seen >= p.r); }
assert.equal(typeof safariDoing, 'function');
console.log('[PASS] safari animals:', all.length, 'in', FIELDS.length, 'fields');
