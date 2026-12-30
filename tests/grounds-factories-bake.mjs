// The bake of the factory yards answers the committed tiles in a region with many of them, the whole takes some minutes (node scripts/bake-grounds-factories.mjs --check), and the
// parts it is made of keep to their rules
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { plan } from '../scripts/bake-grounds-factories.mjs';
import { TILE, decodeTile, tileName } from '../public/grounds/format.js';
import { boxOf, pack } from '../public/grounds/factories/format.js';
import { before, sidesOf } from '../scripts/lib/grounds/factories/halls.mjs';
import { choices } from '../scripts/lib/grounds/factories/things.mjs';
import { USES, useOf } from '../scripts/lib/grounds/factories/uses.mjs';
import { createYard } from '../scripts/lib/grounds/factories/yard.mjs';
import { tilesOf } from '../scripts/lib/grounds/pack.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';

// sides look out of an outline, or into it, whichever way it runs
const hall = [[0, 0], [40, 0], [40, 20], [0, 20]];
for (const P of [hall, [...hall].reverse()]) {
  for (const out of [1, -1]) {
    for (const s of sidesOf(P, out)) {
      const b = before(s, 0, 2, { w: 4, d: 4 });
      assert.equal(b.x > 0 && b.x < 40 && b.z > 0 && b.z < 20, out < 0);
      assert(Math.abs(Math.sin(s.yaw) - s.nx) < 1e-9 && Math.abs(Math.cos(s.yaw) - s.nz) < 1e-9);
    }
  }
}

// lanes: a yard with a gap of 8 m to the road is reached, one of 4 m is not, and nothing is put on a lane
for (const [gap, open] of [[8, true], [4, false]]) {
  const yard = createYard([0, 0, 100, 100], [[0, 0], [100, 0], [100, 100], [0, 100]]);
  const wall = (x0, x1) => [[x0, 60], [x1, 60], [x1, 62], [x0, 62]];
  const buildings = [wall(-60, 50 - gap / 2), wall(50 + gap / 2, 160)].map(P => ({ P }));
  yard.map({ buildings, roads: [{ half: 4, P: [[-60, 80], [160, 80]], kind: 4 }], rails: [] });
  yard.reach();
  const goods = { x: 50, z: 20, yaw: 0, w: 6, d: 4 };
  assert(yard.fits(goods));
  assert.equal(yard.comes(goods), open, `a gap of ${gap} m`);
  yard.take(goods);
  assert(!yard.fits({ ...goods, z: 25 }) && !yard.fits(goods), 'the lane before it stays open');
  assert(!yard.fits({ ...goods, x: 20, z: 58 }) && !yard.fits({ ...goods, x: 20, z: 80 }), 'not in a wall, not on a road');
}

// uses: what the map says goes first, every name in USES can be made
assert.deepEqual(useOf({ kind: 'industrial', tags: { industrial: 'scrap_yard' } }, 1e5, 1e5, 3), { use: 'scrap', said: true });
assert.equal(useOf({ kind: 'works', tags: { man_made: 'pier' } }, 1e5, 1e5, 3), null);
const [px, pz] = xz(127.69, 34.84);
const drawn = Array.from({ length: 300 }, (_, seed) => useOf({ kind: 'industrial', tags: {} }, px, pz, seed).use);
assert(drawn.filter(u => u === 'chemical').length > 200, 'a town of chemicals');
for (const { wall, yard, serve, small } of Object.values(USES)) {
  for (const name of [...wall, ...yard, ...serve, ...(small ? [small] : [])]) {
    if (name === 'lorry') continue;
    for (const t of choices(name, 5, 1)) assert(boxOf(t).every(v => v > .3) && pack(t).every(Number.isSafeInteger), name);
  }
}

// ---- a region again ----

const [cx, cz] = xz(128.38, 36.1);
const [ROUND, HALF] = [6500, 3500]; // metres: what is baked again, and what of it is compared
const { things } = plan({ only: s => s.box[0] < cx + ROUND && s.box[2] > cx - ROUND && s.box[1] < cz + ROUND && s.box[3] > cz - ROUND });
const written = tilesOf(things.map(t => ({ x: t.x, z: t.z, row: pack(t) })));
let count = 0;
for (const { gx, gz, bytes } of written) {
  const near = rows => rows.filter(r => Math.abs(gx * TILE + r[0] / 10 - cx) < HALF && Math.abs(gz * TILE + r[1] / 10 - cz) < HALF);
  const [now, then] = [near(decodeTile(bytes)), near(decodeTile(new Uint8Array(readFileSync(new URL('../public/data/grounds/' + tileName('factories', gx, gz), import.meta.url)))))];
  assert.deepEqual(now, then, `run node scripts/bake-grounds-factories.mjs (tile ${gx}, ${gz})`);
  count += now.length;
}
assert(count > 1000, String(count));
console.log(`[PASS] ${count} things of a region as committed`);
