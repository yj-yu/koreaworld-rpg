import assert from 'node:assert/strict';
import * as THREE from 'three';
import { runAll } from '../src/frame-work.js';
import { landAt, toXZ } from '../scripts/bake-salt-pans.mjs';
import { SPOTS } from '../public/nature/ice-fishing-plan.js';
import { CELL, MOST_CM, SIZE, iceMap, shores } from '../public/nature/ice-map.js';
import { profile, read } from '../public/nature/ice-plan.js';
import { createLakeIce } from '../public/nature/lake-ice.js';
import { createSlopes } from '../public/visit/east/ski/slopes.js';

// Independent oracle: walk diagonally as far as possible, then straight.
// The open boundary contributes no dry cells.
function nearest(wet, n, q) {
  let best = 1e4;
  for (let k = 0; k < wet.length; k++) {
    if (wet[k]) continue;
    const dx = Math.abs(k % n - q % n);
    const dz = Math.abs(Math.floor(k / n) - Math.floor(q / n));
    best = Math.min(best, Math.min(dx, dz) * Math.SQRT2 + Math.abs(dx - dz));
  }
  return best;
}

for (let mask = 0; mask < 512; mask++) {
  const wet = Uint8Array.from({ length: 9 }, (_, k) => (mask >> k) & 1);
  const actual = shores(wet, 3);
  actual.forEach((d, q) => assert.ok(Math.abs(d - nearest(wet, 3, q)) < 1e-6));
}

const cover = (x, z) => {
  const cell = landAt(x, z);
  return cell?.cover === 13 && !cell.sea ? 3 : 0;
};
let total = 0;
for (const { name, at } of SPOTS) {
  const [x, z] = toXZ(...at);
  const line = profile(...at, 100, 80);
  const wet = new Uint8Array(SIZE * SIZE);
  let k = 0;
  const steps = iceMap(x, z, (a, b) => {
    const c = cover(a, b);
    wet[k++] = +(c === 3);
    return c;
  }, line);
  let turn, slices = 0;
  do {
    turn = steps.next();
    if (k === wet.length) slices++;
  } while (!turn.done);
  const map = turn.value;
  const live = runAll(iceMap(x, z, cover, line, undefined, true));
  assert.deepEqual(live.box, map.box);
  assert.equal(live.wet, map.wet);
  assert.equal(live.most, map.most);
  assert.equal(live.data.byteLength, SIZE * SIZE);
  for (let q = 0; q < wet.length; q++) assert.equal(live.data[q], map.data[q * 4], name);
  assert.ok(map.wet > 0 && slices > 4, name + ': work must yield after terrain sampling');
  assert.equal(map.wet, wet.reduce((n, cell) => n + cell, 0));
  total += map.wet;
  // Check the packed thickness, shoreline and alpha bytes for a sample
  // of both wet and dry cells without assuming a fixed land-cover version.
  let water = 0;
  for (let q = 0; q < wet.length; q++) {
    if (wet[q] ? water++ % 101 : q % 4096) continue;
    const d = nearest(wet, SIZE, q);
    const cm = read(line, Math.max(0, d - .5) * CELL);
    assert.equal(map.data[q * 4], Math.round(Math.min(1, cm / MOST_CM) * 255), name);
    assert.equal(map.data[q * 4 + 1], Math.min(255, Math.round(d * CELL / 4)), name);
    assert.equal(map.data[q * 4 + 3], 255);
  }
}

// Move the texture across two reservoirs. No second copy of the latest
// thickness map may be pinned by the texture after the first refresh.
const origin = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
globalThis.__game = { coverAt: cover, manifest: { origin }, streamer: { hasTerrainAt: () => true }, st: {} };
globalThis.__koopSea = { uSea: { value: new Float32Array(4) }, tSea: { value: null } };
let latest, clock = 0;
globalThis.__koopWork = { run: steps => (latest = runAll(steps)) };
globalThis.performance = { now: () => clock };
Date.now = () => Date.UTC(2026, 0, 20);
const sea = { stats: {} };
const ice = createLakeIce({ THREE, H: () => 100 }, sea);
let texture;
for (const spot of [SPOTS[0], SPOTS[2]]) {
  const point = toXZ(...spot.at);
  clock += 3000;
  ice.tick(...point);
  await new Promise(resolve => setImmediate(resolve));
  ice.tick(...point);
  assert.ok(ice.stats.on);
  texture ||= __koopSea.tSea.value;
  assert.equal(texture, __koopSea.tSea.value);
  assert.equal(texture.image.data, latest.data);
  assert.equal(texture.format, THREE.RedFormat);
  assert.equal(texture.image.data.byteLength, SIZE * SIZE);
  // A half-cell diagonal samples four pixels, including across a row boundary.
  const q = (SIZE / 2) * (SIZE + 1);
  const cm = [q, q + 1, q + SIZE, q + SIZE + 1].reduce((s, i) => s + latest.data[i], 0) / 4 / 255 * MOST_CM;
  __game.coverAt = () => 3;
  assert.equal(ice.at(latest.box[0] + (SIZE / 2 + .5) * CELL, latest.box[1] + (SIZE / 2 + .5) * CELL), cm);
  __game.coverAt = cover;
}
let releases = 0;
texture.addEventListener('dispose', () => releases++);
clock += 3000;
__game.coverAt = () => 0;
ice.tick(10000, 0);
await new Promise(resolve => setImmediate(resolve));
assert.equal(ice.stats.wet, 0);
assert.equal(latest.data, undefined, 'no dry texture allocation');
assert.equal(releases, 1);
assert.equal(__koopSea.tSea.value, null);
__game.coverAt = () => 3;
assert.equal(ice.at(10000, 0), 0, 'no stale ice before the next tick');
__game.coverAt = cover;
const point = toXZ(...SPOTS[0].at);
clock += 3000;
ice.tick(...point);
await new Promise(resolve => setImmediate(resolve));
ice.tick(...point);
assert.ok(ice.stats.on);
__koopSea.tSea.value.addEventListener('dispose', () => releases++);
const coastal = {};
__koopSea.tSea.value = coastal;
__koopSea.uSea.value[3] = 1;
sea.stats.on = true;
ice.tick(...point);
assert.equal(releases, 2);
ice.dispose();
assert.equal(releases, 2);
assert.equal(__koopSea.tSea.value, coastal);
assert.equal(__koopSea.uSea.value[3], 1);

// Ski snow and coastal water take turns with ice in the same sampler.
// Returning before the normal refresh delay must restore collision as well.
const slot = __koopSea;
const blank = slot.tSea.value = {};
slot.uSea.value = new Float32Array(24);
sea.stats.on = false;
let jobs = 0;
__koopWork.run = steps => { jobs++; return runAll(steps); };
const lakes = createLakeIce({ THREE, H: () => 100 }, sea);
const flush = () => new Promise(resolve => setImmediate(resolve));
const other = toXZ(...SPOTS[2].at);
lakes.tick(...point);
await flush();
lakes.tick(...point);
const cm = lakes.at(...point), pixels = slot.tSea.value.image.data;
assert.ok(cm > 0);
const resort = createSlopes({ THREE, G: () => __game }, {}, [[0, 0, 6]], []);
runAll(resort.make());
resort.step(false);
clock += 500;
lakes.tick(0, 0);
assert.equal(slot.uSea.value[3], -2);
assert.equal(lakes.at(...point), 0);
resort.dispose();
assert.equal(slot.tSea.value, blank);
clock += 500;
lakes.tick(...point);
assert.equal(slot.tSea.value.image.data, pixels);
assert.equal(lakes.at(...point), cm);
assert.equal(jobs, 1);

function coast() {
  sea.stats.on = true;
  slot.tSea.value = coastal;
  slot.uSea.value[3] = 1;
  lakes.tick(0, 0);
}
function inland(where) {
  sea.stats.on = false;
  slot.tSea.value = blank;
  slot.uSea.value[3] = 0;
  lakes.tick(...where);
}
coast();
inland(other);
assert.equal(jobs, 2, 'immediately sample the distant reservoir');
assert.equal(lakes.at(...point), 0);
await flush();
assert.ok(lakes.at(...other) > 0);
coast();
clock += 21000;
coast();
inland(other);
assert.equal(jobs, 3, 'a long absence needs fresh pixels');
await flush();
clock += 3000;
let finish;
__koopWork.run = steps => new Promise(resolve => { finish = () => resolve(runAll(steps)); });
lakes.tick(...point);
coast();
inland(other);
finish();
await flush();
assert.ok(lakes.at(...other) > 0, 'an old job cannot overwrite the resumed map');
assert.equal(lakes.at(...point), 0);
lakes.dispose();

// A direct trip between two reservoirs does not go through the sea or
// resort handoff. Finish the abandoned sampler after its replacement.
const trip = createLakeIce({ THREE, H: () => 100 }, sea);
let samples = 0, started = 0, resume;
__game.coverAt = (x, z) => { samples++; return cover(x, z); };
__koopWork.run = steps => {
  if (++started !== 1) return runAll(steps);
  assert.equal(steps.next().done, false);
  return new Promise(resolve => { resume = () => resolve(runAll(steps)); });
};
trip.tick(...point);
const firstSlice = samples;
assert.ok(firstSlice > 0 && firstSlice < SIZE * SIZE);
clock += 500;
trip.tick(...other);
await flush();
assert.equal(started, 2, 'the destination need not wait for a paused source job');
resume();
await flush();
assert.equal(samples, firstSlice + SIZE * SIZE, 'the source performs no further terrain reads');
assert.equal(trip.at(...point), 0);
assert.ok(trip.at(...other) > 0);
const sampler = slot.tSea.value;
clock += 500;
trip.tick(...point);
await flush();
assert.equal(started, 3, 'bypass the previous lake’s cooldown');
assert.equal(slot.tSea.value, sampler);
assert.ok(trip.at(...point) > 0);
assert.equal(trip.at(...other), 0);
trip.dispose();
console.log('[OK] ice distance, pixels and texture reuse', { spots: SPOTS.length, wet: total });
