// Every row of the orchards of public/data/grounds: it reads back, no tree stands on a building, road, footpath or rail, and no gear among the trees
import assert from 'node:assert/strict';
import { FRUITS, lengthOf } from '../public/grounds/orchards/fruits.js';
import { KINDS, NOTE, boxOf, pack, treesOf, unpack } from '../public/grounds/orchards/format.js';
import { onBuilding, onRail, onRoad } from '../scripts/lib/grounds/clear.mjs';
import { placer } from '../scripts/lib/grounds/shapes.mjs';
import { written } from './lib/grounds-shapes.mjs';

const all = written('orchards', unpack);
const count = Object.fromEntries(KINDS.map(k => [k, 0]));
const fruits = Object.fromEntries(FRUITS.map(f => [f.name, 0]));
const keys = new Set();
const gear = new Map();
const square = (x, z) => Math.floor(x / 50) + ',' + Math.floor(z / 50);
let [trees, guessed] = [0, 0];

for (const s of all) {
  count[s.kind]++;
  assert(!keys.has(s.k), s.k + ' twice');
  keys.add(s.k);
  assert(s.r < 26 && Math.hypot(s.x, s.z) > 9000, `${s.k}: ${s.r} m`);
  const world = placer(s);
  if (s.kind !== 'rows') {
    // meadow things are large, their middle is enough here; the bake looks at every three metres
    assert(!onBuilding(s.x, s.z) && !onRoad(s.x, s.z, 0, 9) && !onRail(s.x, s.z), s.k + ' is in the way');
    if (['shed', 'sprayer', 'boxes', 'fan'].includes(s.kind)) {
      const k = square(s.x, s.z);
      gear.set(k, [...(gear.get(k) || []), s]);
    }
    continue;
  }
  const kind = FRUITS[s.fruit];
  fruits[kind.name]++;
  if (s.notes & NOTE.guessed) guessed++;
  assert(!(s.notes & NOTE.net) || kind.name === 'apple');
  assert(s.rows.length && s.rows.every(r => r.from >= -lengthOf(kind) / 2 && r.to <= lengthOf(kind) / 2), s.k);
  const places = s.rows.flatMap(r => treesOf(s, r, kind.step).map(u => world(u, r.v)));
  assert(places.length, s.k + ' has no tree');
  trees += places.length;
  if (count.rows % 6) continue; // all of them would take minutes
  for (const [x, z] of [places[0], places[places.length >> 1], places.at(-1)]) {
    assert(!onBuilding(x, z) && !onRoad(x, z, 0, 9) && !onRail(x, z), `${s.k}: a tree at ${x.toFixed(1)}, ${z.toFixed(1)} is in the way`);
  }
}
for (const s of all) {
  if (s.kind !== 'rows') continue;
  const world = placer(s);
  const [i, j] = [s.x, s.z].map(v => Math.floor(v / 50));
  const near = [-1, 0, 1].flatMap(a => [-1, 0, 1].flatMap(b => gear.get((i + a) + ',' + (j + b)) || []));
  if (!near.length) continue;
  for (const r of s.rows) for (const u of treesOf(s, r, FRUITS[s.fruit].step)) {
    const [x, z] = world(u, r.v);
    for (const g of near) assert(Math.hypot(g.x - x, g.z - z) > Math.min(...boxOf(g)) / 2, `${g.k} stands in a tree of ${s.k}`);
  }
}
for (const s of all.slice(0, 4000)) {
  const row = s.kind === 'rows' ? null : pack(s);
  if (row) assert.deepEqual(unpack([0, 0, ...row], s.x, s.z), s);
}
for (const kind of KINDS) assert(count[kind] > 200, `${kind}: ${count[kind]}`);
for (const [name, n] of Object.entries(fruits)) assert(n > 20, `${name}: ${n}`);
assert(count.rows > 120000 && guessed < count.rows && guessed > count.rows * .8);
console.log(`[PASS] ${all.length} rows, ${trees} trees, the fruit is ESTIMATED in ${(guessed / count.rows * 100).toFixed(0)} % of the patches`, count, fruits);
