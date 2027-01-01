// Drying yards: in winter only, in the villages known for them, rows with room to walk
import assert from 'node:assert/strict';
import { CELL, layBlock, probes } from '../public/nature/farmland-plan.js';
import { PITCH, RACK, YARDS, hung, placeYards, standing, yardAt } from '../public/nature/drying-racks.js';
import { SECTIONS } from '../public/nature/farmland-shapes.js';
import { landAt, toXZ } from '../scripts/bake-salt-pans.mjs';

assert(SECTIONS[RACK], 'a section for the rack');
const WINTER = 20;
const FARM = 11;

// ---- year ----

assert(standing(340) && !hung(340), 'bare logs in December');
assert(standing(WINTER) && hung(WINTER));
assert(!standing(200) && !hung(200));
for (let d = 0; d < 366; d++) assert(!hung(d) || standing(d), 'no fish without a rack');
assert.equal(layBlock(3, 4, 'racks', {}, 0, 200).length, 0);

// ---- places ----

const yards = placeYards(toXZ);
for (const yard of yards) {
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
  // Yongdae-ri dries on some 20 ha, about four blocks
  assert(n >= 1 && n <= 24, `${yard.name}: ${n} blocks`);
  if (yard.name === 'Yongdae-ri') assert(n >= 3 && n <= 9, `${n}`);
}
assert.equal(yardAt(yards, 0, 0, 0, 0), null);
assert.equal(YARDS.filter(y => y[5] === 1).length, 1, 'saury in Guryongpo only');

// ---- a yard ----

for (const angle of [0, .6, 2.1]) {
  const P = layBlock(-3, 7, 'racks', { fish: 0 }, angle, WINTER);
  assert(P.length > 80 && P.every(p => p.kind === RACK));
  for (const p of P) for (const [x, z] of probes(p)) assert(Math.abs(x + 2.5 * CELL) < CELL / 2 && Math.abs(z - 7.5 * CELL) < CELL / 2);
}
const rows = [...new Set(layBlock(-3, 7, 'racks', { fish: 0 }, 0, WINTER).map(p => p.z))].sort((a, b) => a - b);
const gaps = rows.slice(1).map((z, k) => z - rows[k]);
assert(Math.min(...gaps) > PITCH - .01 && gaps.some(g => g > 1.9 * PITCH), 'a lane for the cart');
console.log(`[OK] ${YARDS.length} drying yards`);
