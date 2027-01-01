// Where the map has a playground, the layers that guess leave it free: no estimated one in its estate, no stalls, seats, trees or lawn on it
import assert from 'node:assert/strict';
import { encodeTile } from '../public/grounds/format.js';
import { encodePlayground } from '../public/grounds/playgrounds/format.js';
import { boxesRound, playgroundsRound, store, waitForPlaygrounds } from '../public/grounds/playgrounds/real.js';
import { make as makeGrounds } from '../public/props/apt-grounds.js';
import { make as makeLots } from '../public/props/apt-lots.js';
import { make as makeParks } from '../public/props/small-parks.js';
import * as THREE from 'three';
import * as sp from '../src/street-props.js';

const L = { THREE, ...sp };
const [X, Z] = [16000 * 3 + 1100, 16000 * 4 + 1100]; // a place of the test, in tile 3, 4 of the land
const slab = (x, z) => {
  const [a, b] = [22, 5.5];
  return { k: 1, top: 40, x0: x - a, x1: x + a, z0: z - b, z1: z + b, pts: [x - a, z - b, x + a, z - b, x + a, z + b, x - a, z + b] };
};
const coll = [slab(X, Z), slab(X, Z + 45), slab(X, Z + 90), slab(X + 65, Z)];
const bAt = (x, z) => coll.filter(b => x > b.x0 - .4 && x < b.x1 + .4 && z > b.z0 - .4 && z < b.z1 + .4);
const ctx = { tx: Math.floor(X / 500), tz: Math.floor(Z / 500), coll, bAt, rd: () => false, H: () => 10, roads: [] };
const [AG, AL, SP] = [makeGrounds(L), makeLots(L), makeParks(L)];
const mk = [{ x: X, z: Z, r: 500 }];
// a park with a seat on every side of its middle and one tree
const seats = [[-60, 0], [60, 0], [0, -60], [0, 60]].flatMap(([a, b]) => [2, a, b, 0]);
const BY = SP.index([[X - 250, Z - 100, 1600, 0, [...seats, 3, 180, 180, 0], [-200, -200, 200, -200, 200, 200, -200, 200]]]);
const parkCtx = { ...ctx, tx: Math.floor((X - 250) / 500), tz: Math.floor((Z - 100) / 500), BY, lamps: true };
const estimate = () => {
  const boxes = AG.place(ctx);
  const own = AG.placeSteps.last;
  AL.place({ ...ctx, mk });
  const lots = AL.placeSteps.last;
  const park = SP.place(parkCtx);
  return { boxes, stalls: own.stalls, playgrounds: own.playgrounds, lots, park, did: SP.placeSteps.last };
};

// two mapped playgrounds: in front of the second block, where stalls would be, and in the middle of the park
const ring = (x, z, a, b) => [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]];
const played = [[X, Z + 22, 12, 14], [X - 250, Z - 100, 8, 8]].map(([x, z, a, b]) => ({ x, z, yaw: 0, setting: 'estate', sand: false, fence: false, named: false, ring: ring(x, z, a, b), entrance: [0, b], pieces: [] }));
const tile = encodeTile(played.map(p => [(p.x - 48000) * 10, (p.z - 64000) * 10, ...encodePlayground(p)]));
const asked = [];
const real = globalThis.fetch;
globalThis.fetch = async url => {
  asked.push(String(url).split('/').pop());
  return { ok: true, json: async () => ({ groups: { playgrounds: [3, 4] } }), arrayBuffer: async () => tile.slice().buffer };
};
// the first look asks for them, and finds nothing yet
const before = estimate();
assert.equal(before.playgrounds.length, 1, 'an estate without a mapped one gets an estimated one');
assert.equal(before.did.benches, 4);

const wait = waitForPlaygrounds(ctx);
let turns = 0;
while (!wait.next().done) {
  assert(turns++ < 50, 'the wait ends');
  await new Promise(r => setTimeout(r, 2));
}
assert(turns > 0);
assert.deepEqual(asked, ['index.json', 'playgrounds_3_4.bin']);
globalThis.fetch = real;

const near = playgroundsRound(X, Z, 300);
assert.equal(near.all.length, 2);
assert(near.covers(X + 11, Z + 22) && !near.covers(X + 13, Z + 22) && near.covers(X + 13, Z + 22, 1.5) && !near.covers(X + 15, Z + 22, 1.5));
assert.deepEqual(boxesRound(X, Z, 30).map(b => b.slice(0, 4)), [[X - 12, Z + 8, X + 12, Z + 36]]);

const after = estimate();
assert.equal(after.playgrounds.length, 0, 'the estimated playground goes');
assert(after.stalls.length > 0 && after.stalls.length < before.stalls.length, 'stalls stay, but not on the mapped one');
for (const s of [...after.stalls, ...after.lots.stalls]) assert(!near.covers(s.x, s.z), 'no stall on it');
for (const p of after.lots.playgrounds) assert(!near.covers(p.x, p.z, 5));
assert(before.lots.playgrounds.length + before.lots.agPlaygrounds > after.lots.playgrounds.length, 'the mapped one counts for the estate');
assert.equal(after.did.benches, 0, 'seats on it go');
assert.equal(after.did.trees, before.did.trees, 'a tree beside it stays');
assert(after.did.cells < before.did.cells, 'no lawn on it');
for (const it of after.park) assert(!near.covers(it.x, it.z), 'nothing of the park on it');

console.log(`[PASS] stalls ${before.stalls.length} -> ${after.stalls.length}, estimated playgrounds ${before.playgrounds.length} -> 0, lawn ${before.did.cells} -> ${after.did.cells} m2`);
