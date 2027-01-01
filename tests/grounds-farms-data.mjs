// Every row of the farms of public/data/grounds: it reads back, stands off buildings, roads, paths and rails, and off the other things of the group
import assert from 'node:assert/strict';
import { NAMES, boxOf, pack } from '../public/grounds/farms/format.js';
import { LONGEST } from '../public/grounds/farms/standards.js';
import { grow } from '../public/grounds/golf/surface.js';
import { isFree, gridOver, onBuilding, onRail, onRoad } from '../scripts/lib/grounds/clear.mjs';
import { meet } from '../scripts/lib/grounds/pits/plot.mjs';
import { area, placer } from '../scripts/lib/grounds/shapes.mjs';
import { farmRows } from './lib/grounds-farms.mjs';

const all = farmRows();
const count = Object.fromEntries(NAMES.map(k => [k, 0]));
const keys = new Set();
const squares = new Map();
let places = 0;
for (const s of all) {
  const what = `${s.kind} at ${s.x}, ${s.z}`;
  count[s.kind]++;
  assert(!keys.has(s.k), `${s.k} twice`);
  keys.add(s.k);
  assert(Math.hypot(s.x, s.z) > 9000, what);
  if (s.kind === 'pond') {
    const ring = s.P.map(([u, v]) => [s.x + u, s.z + v]);
    assert.equal(pack({ ...s, ring }).length, 3 + 2 * s.P.length);
    assert(s.P.length > 2 && s.P.length < 20 && area(s.P) > 90, `${what}: ${s.P.length} corners, ${area(s.P)} m2`);
    for (const [x, z] of [[s.x, s.z], ...ring, ...grow(s.P, 1.2).map(([u, v]) => [s.x + u, s.z + v])]) assert(!onBuilding(x, z) && !onRoad(x, z) && !onRail(x, z), `${what} is taken`);
    continue;
  }
  assert(!s.long || s.long >= 5 && s.long <= LONGEST, `${what}: ${s.long} m`);
  const [w, d] = boxOf(s);
  const at = placer(s);
  for (const p of gridOver({ long: w, wide: d }, 6)) {
    const [x, z] = at(...p);
    assert(!onBuilding(x, z) && !onRoad(x, z) && !onRail(x, z), `${what} on a building, road or rail`);
    places++;
  }
  assert(isFree(s.x, s.z, .4, 9), `${what} on a path`);
  const k = Math.floor(s.x / 100) + ',' + Math.floor(s.z / 100);
  if (!squares.has(k)) squares.set(k, []);
  squares.get(k).push({ ...s, w, d });
}
// tractors stand in their sheds, all else apart
let pairs = 0;
for (const [k, list] of squares) {
  const [i, j] = k.split(',').map(Number);
  const near = [-1, 0, 1].flatMap(a => [-1, 0, 1].flatMap(b => squares.get(`${i + a},${j + b}`) || []));
  for (const a of list) {
    for (const b of near) {
      if (a.k >= b.k || a.kind === 'tractor' && b.kind === 'machines' || b.kind === 'tractor' && a.kind === 'machines') continue;
      assert(!meet(a, b, -.1), `${a.k} in ${b.k}`);
      pairs++;
    }
  }
}
for (const kind of NAMES) assert(count[kind] > 15, `${kind}: ${count[kind]}`);
assert(count.tunnel > 9000 && all.length > 24000);
console.log(`[PASS] ${all.length} rows, ${places} places free, ${pairs} pairs apart`, count);
