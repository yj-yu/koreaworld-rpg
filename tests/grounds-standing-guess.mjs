// Where the map has the arm of a car park or a place for sorted waste, an estate gets no estimated one beside it, and nothing is guessed onto a mapped toilet
import assert from 'node:assert/strict';
import { encodeTile } from '../public/grounds/format.js';
import { packThing } from '../public/grounds/standing/format.js';
import { boxesOfStanding, standingRound, waitForStanding } from '../public/grounds/standing/real.js';
import { make } from '../public/props/apt-grounds.js';
import * as THREE from 'three';
import * as sp from '../src/street-props.js';

const [X, Z] = [16000 * 3 + 1100, 16000 * 4 + 1100]; // a place of the test, in tile 3, 4 of the land
const slab = (x, z) => ({ k: 1, top: 40, x0: x - 22, x1: x + 22, z0: z - 5.5, z1: z + 5.5, pts: [x - 22, z - 5.5, x + 22, z - 5.5, x + 22, z + 5.5, x - 22, z + 5.5] });
const coll = [slab(X, Z), slab(X, Z + 45), slab(X, Z + 90)];
const bAt = (x, z) => coll.filter(b => x > b.x0 - .4 && x < b.x1 + .4 && z > b.z0 - .4 && z < b.z1 + .4);
// a street in front of the estate and the drive that leaves it
const roads = [{ c: 2, w: 12, pts: [[X - 120, Z - 50], [X + 120, Z - 50]] }, { c: 4, w: 5, pts: [[X + 40, Z - 50], [X + 40, Z + 120]] }];
const ctx = { tx: Math.floor(X / 500), tz: Math.floor(Z / 500), coll, bAt, rd: () => false, H: () => 10, roads };
const grounds = make({ THREE, ...sp });
const estimate = () => {
  grounds.place(ctx);
  return grounds.placeSteps.last;
};

const real = globalThis.fetch;
let tile;
globalThis.fetch = async () => ({ ok: true, json: async () => ({ groups: { standing: [3, 4] } }), arrayBuffer: async () => tile.slice().buffer });
const before = estimate(); // the first look asks for the map, and finds nothing yet
assert.equal(before.booths.length, 1, 'an estate without a mapped barrier gets an estimated one');
assert.equal(before.recycling.length, 3);
const [booth, bay, stall] = [before.booths[0], before.recycling[0], before.stalls[Math.floor(before.stalls.length / 2)]];
const [sx, sz] = Array.isArray(stall) ? stall : [stall.x, stall.z];
const things = [
  { kind: 'arm', x: booth.x + 6, z: booth.z + 4, wide: 4, deep: .3, high: 1 },
  { kind: 'station', x: bay.x + 1, z: bay.z, wide: 4.2, deep: 1.8, high: 2.4 },
  { kind: 'toilet', x: sx, z: sz, wide: 4.6, deep: 3.4, high: 3 },
];
tile = encodeTile(things.map(t => [Math.round((t.x - 48000) * 10), Math.round((t.z - 64000) * 10), ...packThing({ ...t, look: 0 })]));
const wait = waitForStanding(ctx);
for (let turns = 0; !wait.next().done; turns++) {
  assert(turns < 50, 'the wait ends');
  await new Promise(r => setTimeout(r, 2));
}
globalThis.fetch = real;

const after = estimate();
assert.equal(after.booths.length, 0, 'the mapped barrier is the one of the estate');
assert(after.recycling.length < 3 && after.recycling.every(r => Math.hypot(r.x - things[1].x, r.z - things[1].z) > 39), 'no second place for waste beside it');
const near = after.stalls.filter(s => Math.hypot((s.x ?? s[0]) - sx, (s.z ?? s[1]) - sz) < 2.3);
assert.equal(near.length, 0, 'no stall under the toilet');
const round = standingRound(X, Z, 400);
assert(round.covers(sx + 2, sz) && !round.covers(things[0].x, things[0].z) && round.has(['arm'], things[0].x + 5, things[0].z, 6));
assert.equal(boxesOfStanding(X, Z, 400).length, 2, 'an arm takes no ground');
console.log(`[OK] guesses give way: stalls ${before.stalls.length} to ${after.stalls.length}, places for waste ${before.recycling.length} to ${after.recycling.length}`);
