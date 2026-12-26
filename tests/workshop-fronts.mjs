// Workshop fronts: every bay of a flat factory front gets one sheet that starts below the pavement and ends at the top of the storey.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WORK, WORKS, FRONT, bayKind, collector, headOf, isBay, workBays } from '../public/props-ext/workshop-fronts.js';
import { STRIDE } from '../public/props-ext/facade-relief.js';
import { WORKER_TABLES } from '../src/worker-tables.js';

const flat = WORKER_TABLES[16][7];
assert.ok(isBay(flat[0], flat[2], .06, .06, 1e4), 'the marker is still the colour that the worker gives to workshop bays');
assert.ok(!isBay(flat[0], flat[2], 0, 3, 1e4) && !isBay(.4, .1, .06, .06, 1e4), 'other walls are left alone');

const c = collector();
c.bay(0, 0, 21, 0, 8.6, 13.1, 0, 1);
c.wall(0, 0, 9, 0, 14.2, 20, .1, .1, .1);
c.wall(0, 0, 21, 0, 14.2, 20, .59, .53, .42);
c.wall(0, 0, 21, 0, 14.2, 20, .2, .1, .1);
c.bay(40, 0, 61, 0, 8.6, 13.1, 0, 1);
c.wall(40, 0, 61, 0, 14.2, 20, .4, .45, .5);
const W = c.done();
assert.equal(W.length, 2 * WORK);
assert.ok(Math.abs(W[9] - .59) < 1e-6, 'the wall straight above gives the colour');
assert.ok(W[WORK + 9] > W[WORK + 11], 'bluish cladding is not carried down to the pavement');

const t = collector();
t.bay(0, 0, 21, 0, 8.6, 13.1, 0, 1); t.wall(0, 0, 21, 0, 14.2, 50, .59, .53, .42);
t.bay(0, 9, 21, 9, 8.6, 13.1, 0, 1);
const tower = []; for (const o of [0, WORK]) workBays(t.done(), o, 0, -16, 64, () => 10, (...w) => tower.push(Math.floor(w[19] - 64)));
assert.ok(tower.length === 10 && tower.every(k => k === 4 || k === 0), 'tall blocks and glass towers get glass fronts, no old steel windows');

const slope = x => 10 + x * .012, all = [];
for (let x = 0; x < 64; x += 32) for (const o of [0, WORK]) workBays(W, o, x, -16, 32, slope, (...w) => all.push(w));
const bays = all.filter(w => w[19] >= 64);
assert.equal(bays.length, 10, 'five bays of 4.2 m on each front, none twice across the cells');
for (const w of all) { assert.equal(w.length, STRIDE); assert.ok(w.every(Number.isFinite)); }
for (const w of bays) {
  const g = Math.min(slope(w[0]), slope(w[0] + w[2]));
  assert.ok(w[4] < g && w[4] > g - .4, 'starts just below the pavement');
  assert.ok(Math.abs(w[5] - 14.2) < 1e-5 && w[6] === -FRONT);
  assert.ok(w[20] < 0 && w[21] < 0 && w[22] < 0, 'no window bars');
  assert.ok(headOf(w[5] - Math.max(slope(w[0]), slope(w[0] + w[2]))) > 2.1, 'one can walk in upright');
}
const none = []; workBays(W, 0, 0, -16, 64, () => 12.5, (...w) => none.push(w));
assert.equal(none.length, 0, 'no openings where the storey is nearly buried');

const share = Array(6).fill(0);
for (let i = 0; i < 100; i++) for (let j = 0; j < 100; j++) share[bayKind((i + .5) / 100, (j + .5) / 100, false)] += 1e-4;
assert.ok(share.every(s => s > .03 && s < .5) && share[1] > .2, 'every kind of bay occurs, none rules, and enough shutters are up by day: ' + share.map(s => s.toFixed(2)));
assert.ok(fs.readFileSync('public/props-ext/facade-relief.js', 'utf8').includes("'\\n' + LAUNDRY + WORKS"), 'the pane material draws them');
assert.equal((WORKS.match(/{/g) || []).length, (WORKS.match(/}/g) || []).length);
console.log('workshop fronts: ' + share.map(s => Math.round(s * 100) + '%').join(' '));
