// The bake of the orchards answers the committed tiles. All of it takes minutes, so one outline in 30 and the smaller ones of them: each of their rows is written as it comes
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeTile, tileName } from '../public/grounds/format.js';
import { plan, rowsOf } from '../scripts/bake-grounds-orchards.mjs';
import { DIR, tilesOf } from '../scripts/lib/grounds/pack.mjs';

let n = 0;
const { things, count, left, kept, mapped } = plan({ wanted: s => n++ % 30 === 0 && s.size < 5e4 });
const sum = of => Object.values(of).reduce((a, b) => a + b, 0);
assert.equal(kept.length + sum(left.orchard) + sum(left.meadow), mapped, 'every outline is laid out or counted as left out');
assert(kept.filter(s => s.kind === 'orchard').length > 4500 && kept.filter(s => s.kind === 'meadow').length > 3700);
assert(things.length > 1500, String(things.length));
for (const { gx, gz, bytes } of tilesOf(rowsOf(things))) {
  const there = new Set(decodeTile(readFileSync(`${DIR}/${tileName('orchards', gx, gz)}`)).map(String));
  for (const row of decodeTile(bytes)) assert(there.has(String(row)), `run node scripts/bake-grounds-orchards.mjs: ${row} is not in tile ${gx}, ${gz}`);
}
console.log(`[PASS] ${things.length} rows of ${sum(Object.fromEntries(Object.entries(count).map(([k, c]) => [k, c.mapped])))} outlines as committed`);
