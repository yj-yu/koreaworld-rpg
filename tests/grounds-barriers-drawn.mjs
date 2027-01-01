// No wall or fence of the map runs across a pitch or playground, or beside the fence that the game puts round one.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDrawn } from '../scripts/lib/grounds/barriers/drawn.mjs';
import { decodeBarrier } from '../public/grounds/barriers/format.js';
import { TILE, decodeTile, tileName } from '../public/grounds/format.js';

const square = (x, z, h) => [[x - h, z - h], [x + h, z - h], [x + h, z + h], [x - h, z + h]];
const at = createDrawn([{ why: 'pitch', fence: true, ring: square(0, 0, 10) }, { why: 'playground', fence: false, ring: square(100, 0, 10) }]);
assert.equal(at(0, 0), 'pitch');
assert.equal(at(12, 0), 'pitch', 'a fence of the map 2 m beside a fenced pitch would be doubled');
assert.equal(at(13, 0), null);
assert.equal(at(100, 0), 'playground');
assert.equal(at(110.5, 0), null, 'the only fence of an open playground stays');
assert.equal(at(109.5, 0), null);

const DIR = new URL('../public/data/grounds/', import.meta.url);
const { barriers } = JSON.parse(readFileSync(new URL('index.json', DIR))).groups;
const drawn = createDrawn();
let points = 0;
let within = 0;
for (let i = 0; i < barriers.length; i += 2) {
  const [gx, gz] = barriers.slice(i, i + 2);
  for (const row of decodeTile(readFileSync(new URL(tileName('barriers', gx, gz), DIR)))) {
    const b = decodeBarrier(row, gx * TILE + row[0] / 10, gz * TILE + row[1] / 10);
    for (let k = 1; k < b.points.length; k++) {
      const [p, q] = [b.points[k - 1], b.points[k]];
      points++;
      if (drawn((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) within++;
    }
  }
}
assert(points > 60000, 'the walls are there: ' + points);
assert(within / points < .001, `${within} of ${points} stretches lie on a pitch or playground`);
console.log(`[PASS] ${points} stretches of wall and fence, ${within} on a pitch or playground`);
