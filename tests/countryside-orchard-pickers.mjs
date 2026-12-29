// Pickers in the orchards of the map: only on the days of the harvest, at the trees that stand there, and looking at them
import assert from 'node:assert/strict';
import { FRUITS, lengthOf, rowsOf } from '../public/grounds/orchards/fruits.js';
import { pickingOf } from '../public/grounds/orchards/calendar.js';
import { pack, treesOf, unpack } from '../public/grounds/orchards/format.js';
import { inMapped } from '../public/countryside/people/crews/mapped-orchards.js';
import { ROLES } from '../public/countryside/people/tasks.js';
import { placer } from '../scripts/lib/grounds/shapes.mjs';
import { testEnv } from './lib/countryside.mjs';

const env = await testEnv({ H: (x, z) => 20 + .03 * x + .02 * z });
const seen = new Set();
let people = 0;
for (const [fruit, kind] of FRUITS.entries()) {
  const row = Array.from({ length: rowsOf(kind) }, () => [0, lengthOf(kind)]);
  const sites = Array.from({ length: 60 }, (_, i) => unpack([0, 0, ...pack({ kind: 'rows', yaw: .7, fruit, notes: 1, look: 9, rows: row })], 300 + 40 * (i % 8), 200 + 40 * Math.floor(i / 8)));
  const crews = inMapped(() => sites);
  const start = pickingOf(fruit, 9);
  assert.equal(crews(0, 0, 200, start - 20).length, 0, kind.name + ' is not ripe');
  const now = crews(0, 0, 200, start + 5);
  assert.equal(crews(0, 0, 200, start + 5)[0], now[0], 'the same plan while the day lasts');
  if (kind.form === 'roofed') {
    assert.equal(now.length, 0);
    continue;
  }
  assert(now.length > 1 && now.length < 20, `${kind.name}: ${now.length} crews at 60 patches`);
  for (const plan of now) {
    const site = sites.find(s => plan.key.endsWith(s.k));
    const put = [];
    for (const _ of plan.place(p => put.push(p), env));
    assert(put.length > 0 && put.length < 4);
    const world = placer(site);
    const trees = site.rows.flatMap(r => treesOf(site, r, kind.step).map(u => world(u, r.v)));
    for (const p of put) {
      assert(ROLES[p.role], p.role);
      assert(Math.hypot(p.x - plan.x, p.z - plan.z) < plan.r + 2.5);
      const [d, dx, dz] = trees.map(([x, z]) => [Math.hypot(x - p.x, z - p.z), x - p.x, z - p.z]).sort((a, b) => a[0] - b[0])[0];
      assert(d > 1 && d < 2.6 && (dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) / d > .9, `${kind.name}: ${d.toFixed(2)} m from the trunk`);
      seen.add(p.role);
      people++;
    }
  }
}
assert.deepEqual([...seen].sort(), ['climber', 'plucker', 'poler']);
console.log(`[PASS] ${people} pickers at the trees of the mapped orchards`);
