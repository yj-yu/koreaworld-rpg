import assert from 'node:assert/strict';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { crossingIndex, crossingSlot } from '../src/crossing-data.js';
import { encodeCrossingMacros } from '../scripts/lib/korea-crossings.mjs';
import { clearLandings, fit } from '../scripts/lib/municipal-crossings/fit.mjs';
import { edit, extraRows, fingerprint, overlay } from '../scripts/lib/municipal-crossings/packs.mjs';
import { nearbyMarks } from '../scripts/lib/municipal-crossings/select.mjs';

const road = { ax: -100, az: 30, bx: 30, bz: 30, c: 3, half: 3.5, flags: 0, walkable: true };
const row = fit(-10, 29, 2, 4, 7, [road]);
assert.deepEqual(row, { px: -10, pz: 30, ux: 1, uz: 0, width: 7, roadClass: 3 });
assert.ok(clearLandings(row, () => true));
assert.ok(!clearLandings(row, (x, z) => z < 34));
for (const flags of [1, 48, 64, 65, 96, 128]) {
  assert.equal(fit(-10, 29, 2, 4, 7, [{ ...road, flags }]), undefined);
  assert.equal(fit(-10, 29, 2, 4, 7, [road, { ...road, flags, az: 33, bz: 33 }]), undefined);
}
assert.equal(fit(-10, 29, 2, 4, 7, [road, { ...road, ax: -10, bx: -10, bz: 210 }]), undefined);
assert.equal(fit(29, 30, 2, 4, 7, [road]), undefined);
assert.equal(fit(-10, 29, 6, 4, 24, [road]), undefined);
const arms = [{ ...road, ax: 10 }, { ...road, ax: 10, bx: 10, bz: 80 }, { ...road, bx: 10 }];
assert.equal(fit(-10, 29, 2, 4, 7, arms), undefined);

const initial = encodeCrossingMacros([row]);
const near = nearbyMarks(initial);
assert.ok(near(5, 30, 25), 'cross-macro duplicate');
assert.ok(!near(25, 30, 25));
const name = 'xw_-1_0.bin';
const base = inflateRawSync(initial.get(name));
const points = [[4, -550, 300, 10000, 0, 35, 3], [73, -5500, 300, 10000, 0, 35, 3]];
const added = inflateRawSync(extraRows(points).get(name));
const result = overlay(base, added);
const index = crossingIndex(result);
assert.equal(crossingSlot(index, -1, 0).length, 12);
assert.equal(crossingSlot(index, -2, 0).length, 6);
assert.equal(crossingSlot(index, -3, 0).length, 0);
assert.deepEqual(overlay(result, added, true), base);
assert.throws(() => overlay(base, added, true), /suffix/);

const review = { points, packs: { [name]: [fingerprint(base), fingerprint(result)] } };
edit(initial, review);
edit(initial, review);
assert.deepEqual(inflateRawSync(initial.get(name)), result);
edit(initial, review, true);
assert.deepEqual(inflateRawSync(initial.get(name)), base);
assert.throws(() => edit(new Map(), review), /Missing crossing pack/);
initial.set(name, deflateRawSync(added));
assert.throws(() => edit(initial, review), /Reevaluate/);
console.log('[PASS] direction, width, multiple grades, negative coordinates, same and new cells, reversible mixed packs');
