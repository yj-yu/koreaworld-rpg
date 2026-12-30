// Exercise the two fixture passes at a zero-length road joint, then
// fit streamed and fixed shelters on the same curb across grid cells.
import assert from 'node:assert/strict';
import { createStreetlightPlacementScratch, placeStreetlightsSteps } from '../src/props/streetlight-placement.js';
import { fitFixedStops, placeBusStopsSteps } from '../src/props/bus-stop-placement.js';

const pts = [[-110, 12], [-68, 12], [-68, 12], [18, 12], [110, 12]];
const roads = [
  { c: 1, w: 20, pts, sidewalkRuns: [pts] },
  { c: 0, w: 14, pts: [[-45, -34], [-19, -34], [67, -34]] },
  { c: 2, w: 14, pts: [[-48, 61], [40, 61]], lit: { start: 5, sp: 31, count: 2, tee: true, path: true } },
];
const anchors = [-85, -22, 64].map((x, i) => ({ x, z: 12, name: 'stop ' + i, tx: 1, tz: 0 }));
const o = { roads, anchors, cx: 0, cz: 0, R: 175, maxCount: 100, heightAt: () => 3, coverAt: () => 0, isBlocked: () => false };
const run = gen => {
  let n = 0, r;
  while (!(r = gen.next()).done) n++;
  return [r.value, n];
};
const scratch = createStreetlightPlacementScratch();
const [lamps, yields] = run(placeStreetlightsSteps(o, scratch));
const [stops, pauses] = run(placeBusStopsSteps(o));
const fixed = fitFixedStops(anchors.map(a => ({ ...a, z: 23.8 })), o);

assert.ok(yields > 0 && pauses > 0);
assert.equal(lamps.length, 22);
assert.deepEqual(lamps.filter(l => l.tee).map(l => l.x), [-43, -12]);
assert.deepEqual(lamps.filter(l => l.z > 20 && l.z < 30).map(l => l.x), [-94, -62, -30, 2, 34, 66, 98]);
// From -1 the old grid missed the previous lamp at 27 (only 28 m).
// Class 0 needs a 40 m gap on both sides, including across cell zero.
const arterial = lights => lights.filter(l => l.z < 0).map(l => l.x);
assert.deepEqual(arterial(lamps), [-43, -43, -1, -1, 39, 39]);
for (const shift of [-49, -24, -1, 1, 24, 49]) {
  const road = { ...roads[1], pts: roads[1].pts.map(([x, z]) => [x + shift, z]) };
  const [moved] = run(placeStreetlightsSteps({ ...o, roads: [road], cx: shift }, scratch));
  assert.deepEqual(arterial(moved).map(x => x - shift), [-43, -43, -1, -1, 39, 39]);
}
assert.equal(stops.length, anchors.length);
assert.equal(fixed.placed.length, anchors.length);
for (const [i, a] of anchors.entries()) {
  assert.ok(Math.abs(stops[i].x - a.x) < 1e-5);
  assert.ok(Math.abs(stops[i].z - 23.45) < 1e-5);
  assert.equal(fixed.placed[i].x, a.x);
  assert.equal(fixed.placed[i].z, 23.8);
}

// A reused fixture cannot carry a campus light from the last chunk.
const [plain] = run(placeStreetlightsSteps({ ...o, roads: [roads[0], roads[1]] }, scratch));
assert.equal(plain.length, 20);
assert.ok(plain.every(l => !l.tee && l.pool === undefined && l.dim === undefined));
console.log('[PASS] Streetlight spacing, reused fixtures and curbside shelters');
