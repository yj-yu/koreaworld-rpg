// The four tours of Everland: vehicles keep to their roads and float in the water, cabins hang from their ropes, clear of the ground and the houses.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { unpack } from '../public/rides/everland/unpack.js';
import { createPark } from '../public/rides/everland/park.js';
import { AMPHIBIAN, BUS, CABIN, CHAIR } from '../public/rides/everland/tour-sizes.js';
import { FIXED, HUNG, TOURS, TOUR_WAYS } from '../public/rides/everland/tours.js';
import { spin } from '../public/rides/everland/turns.js';
import { LINES, ground, ropeway } from '../scripts/regional-landmarks/everland/ropeway-lines.mjs';
import { AT, SUNK, fromRoad, safariRoad, valleyRoad } from '../scripts/regional-landmarks/everland/tour-routes.mjs';

const raw = readFileSync('public/rides/everland/everland.bin'), { head, ways } = unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), park = createPark(ways, head.feet);
const seats = kind => park.seats[kind].length;
assert.deepEqual(['safaribus', 'boatvalley', 'skycruise', 'humansky'].map(k => seats(k) / TOUR_WAYS[k].cars), [40, 40, 8, 2], 'published seats');

for (const [kind, road, V] of [['safaribus', safariRoad(), BUS], ['boatvalley', valleyRoad(), AMPHIBIAN]]) {
  const { P, g, half } = road;
  P.forEach(([x, y, z], i) => {
    const q = P[(i + 1) % P.length], climb = Math.abs(q[1] - y) / Math.hypot(q[0] - x, q[2] - z);
    assert.ok(climb < .24, `${kind}: a slope of ${(climb * 100).toFixed(0)} % at ${i}`);
    if (!road.wet || i < road.wet.from || i > road.wet.to) assert.ok(y > g(x, z) + .1, `${kind}: the ground covers the road at ${i}`);
    // no two stretches of the road run into each other
    for (let j = i + 9; j < P.length - 9 && j < i + P.length - 9; j++) assert.ok(Math.hypot(P[j][0] - x, P[j][2] - z) > 2 * half + 1, `${kind}: ${i} meets ${j}`);
  });
  // all four corners of the vehicle stay on the earth road or its slopes, also in the bends
  for (let t = 0; t < park.LENGTH[kind]; t += .5) for (const [x, z] of [[V.half, V.front], [-V.half, V.front], [V.half, V.back], [-V.half, V.back]]) {
    const { p, q } = park.pose(kind, t)[kind + '-0-0'], c = spin(q, [x, 0, z]); assert.ok(fromRoad(road, p[0] + c[0] + AT[0], p[2] + c[2] + AT[1]) < half + .9, `${kind} leaves the road at ${t} s`);
  }
}
{ // Lost Valley: the hull is in the water, the floor and the riders are above it, and the ground lies below the water.
  const { P, g, wet } = valleyRoad(); assert.ok(wet.to - wet.from > 60, 'a ride on the water of more than 120 m');
  for (let i = wet.from; i <= wet.to; i++) assert.ok(g(P[i][0], P[i][2]) < wet.level, 'dry at ' + i);
  assert.ok(Math.abs(P[(wet.from + wet.to) >> 1][1] - (wet.level - SUNK)) < 1e-6 && AMPHIBIAN.floor > SUNK + .3);
}
for (const kind of ['skycruise', 'humansky']) {
  const R = ropeway(kind), n = seats(kind), low = kind === 'skycruise' ? -CABIN.floor : -CHAIR.seat + .45, T = park.LENGTH[kind];
  assert.equal(R.pylons.length, kind === 'skycruise' ? 5 : 3, 'published pylons');
  for (let t = 0; t <= T; t += T / 60) {
    const all = Object.values(park.pose(kind, t)); assert.equal(all.length, TOUR_WAYS[kind].cars);
    for (const { p, q } of all) {
      assert.ok(spin(q, [0, 1, 0])[1] > .9999, kind + ' hangs askew'); assert.ok(p[1] - low > ground(p[0], p[2]) + .02, `${kind} touches the ground at ${p.map(v => v.toFixed(1))}`);
      const [x, z] = [p[0] - R.a[0], p[2] - R.a[1]], along = (x * R.d[0] + z * R.d[1]) / R.long; if (along > .02 && along < .98) assert.ok(Math.abs(p[1] - R.height(along)) < .25, kind + ' has left its rope');
    }
    // cars keep their distance on the whole round
    for (let i = 0; i < all.length; i++) { const a = all[i].p, b = all[(i + 1) % all.length].p; assert.ok(Math.hypot(...a.map((v, k) => v - b[k])) > 3, kind + ': two cars touch'); }
  }
  assert.ok(n > 0 && LINES[kind].from[1] > LINES[kind].to[1]);
}
for (const r of TOURS) assert.ok(park.gate[r.name].every(Number.isFinite), r.name);
{ // Ropes, cabins and chairs come last in the file: mesh.js leaves everything from the first cabin on out of the shadows.
  const first = head.parts.findIndex(p => p.name.startsWith(HUNG)); assert.ok(first > 0 && head.parts.slice(first).every(p => /^(skycruise|humansky|ropes-)/.test(p.name)) && head.parts.slice(0, first).every(p => !/^(skycruise|humansky|ropes-)/.test(p.name)));
  assert.ok(FIXED.every(f => head.parts.some(p => p.name === f.name)));
}
console.log('[PASS] everland tours:', TOURS.map(r => `${r.name} ${park.LENGTH[r.kinds[0]].toFixed(0)} s`).join(', '));
