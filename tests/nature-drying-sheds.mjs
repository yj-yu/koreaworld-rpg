// Yards for radish leaves and persimmons: on farmland of the places known for them, filled and emptied with the year, rows that stay under their roof, an aisle to walk in
import assert from 'node:assert/strict';
import { CELL, layBlock, probes } from '../public/nature/farmland-plan.js';
import { SECTIONS } from '../public/nature/farmland-shapes.js';
import { DRYING, UNITS } from '../public/nature/drying-paint.js';
import { RACK, yardAt, yardWithin } from '../public/nature/drying-racks.js';
import { BARE, GREENS, NET, PERSIMMON, ROOF, SHEDS, dried, filled, placeSheds, rowsUnder } from '../public/nature/drying-sheds.js';
import { landAt, toXZ } from '../scripts/bake-salt-pans.mjs';

const FARM = 11;
const NEW_YEARS_EVE = 364;
assert(SECTIONS[NET] && SECTIONS[ROOF]);

// ---- year ----

for (const load of [GREENS, PERSIMMON]) {
  assert.equal(filled(load, 200), 0, 'nothing in July');
  assert.equal(filled(load, 325), 1, 'full late in November');
  assert(filled(load, 380 - 366) < 1 && filled(load, 380 - 366) > 0, 'going down in January');
  assert.equal(filled(load, 60), 0);
  for (let d = 0; d < 366; d++) assert(filled(load, d) >= 0 && filled(load, d) <= 1, `day ${d}`);
}
assert.equal(dried(295), 0);
assert(dried(330) > .3 && dried(330) < .7);
assert.equal(dried(5), 1);

// ---- places ----

for (const yard of placeSheds(toXZ)) {
  let n = 0;
  for (let i = Math.floor((yard.x - yard.r) / CELL); i * CELL < yard.x + yard.r; i++) {
    for (let j = Math.floor((yard.z - yard.r) / CELL); j * CELL < yard.z + yard.r; j++) {
      const x = (i + .5) * CELL;
      const z = (j + .5) * CELL;
      let fields = 0;
      for (const a of [-85, 0, 85]) for (const b of [-85, 0, 85]) if (landAt(x + a, z + b)?.cover === FARM) fields++;
      if (fields >= 4 && yardAt([yard], i, j, x, z)) n++;
    }
  }
  assert(n >= 1 && n <= 30, `${yard.name}: ${n} blocks`);
}
assert.equal(new Set(SHEDS.map(s => s[0])).size, SHEDS.length);

// ---- a block ----

for (const load of [GREENS, PERSIMMON]) {
  let sheds = 0;
  for (let i = 0; i < 12; i++) {
    const angle = i * .37;
    const P = layBlock(i, 7, 'sheds', { fish: load }, angle, NEW_YEARS_EVE);
    const covers = P.filter(p => p.kind === (load === GREENS ? NET : ROOF));
    sheds += covers.length;
    assert.equal(P.length, covers.length * (1 + rowsUnder(load).length));
    for (const p of P) {
      for (const [x, z] of probes(p)) assert(Math.abs(x - (i + .5) * CELL) < CELL / 2 && Math.abs(z - 7.5 * CELL) < CELL / 2);
      if (p.kind !== RACK) continue;
      assert(covers.includes(p.lead) && p.l < p.lead.l && p.h < p.lead.h);
      const v = Math.sin(p.yaw) * (p.x - p.lead.x) + Math.cos(p.yaw) * (p.z - p.lead.z);
      assert(Math.abs(v) > 1.5 && Math.abs(v) < p.lead.w / 2, `a row ${v.toFixed(1)} m from the middle`);
      assert([load, load + BARE].includes(p.count));
    }
    // two covers of a block never meet
    for (const a of covers) for (const b of covers) if (a !== b) assert(Math.hypot(a.x - b.x, a.z - b.z) > Math.min(a.w, a.l) + 2);
  }
  assert(sheds > 12, `${sheds} covers on twelve blocks`);
}
const summer = layBlock(2, 7, 'sheds', { fish: GREENS }, 0, 200).filter(p => p.kind === RACK);
assert(summer.length && summer.every(p => p.count === GREENS + BARE), 'empty bars in summer');

// ---- the rest ----

const blocks = new Map([['a', { farm: 'rice', i: 0, j: 0 }], ['b', { farm: 'sheds', i: 4, j: 0 }], ['c', null]]);
assert.equal(yardWithin(blocks, 4.5 * CELL, 100), 0);
assert.equal(yardWithin(blocks, 120, 120), 4 * CELL - 120);
assert.equal(yardWithin(undefined, 0, 0), Infinity);
for (const { bars, size } of UNITS) bars.forEach((b, k) => assert(b - size > (bars[k - 1] || 0) - .01, 'the lower end stays above the next bar'));
assert(!/undefined|NaN/.test(DRYING));
console.log(`[OK] ${SHEDS.length} villages with nets and roofs`);
