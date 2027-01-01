// Small things in the open outside Seoul as they are written: nothing in a building, nothing that shuts a road or a trail of the game, no two at one place, none that
// another layer draws, what is in view stays small, and the bake answers the same again.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KINDS, NOTE, decodeThing } from '../public/grounds/standing/format.js';
import * as theme from '../public/grounds/standing/theme.js';
import { bake } from '../scripts/bake-grounds-standing.mjs';
import { onBuilding, onRail, onRoad } from '../scripts/lib/grounds/clear.mjs';
import { placer, roadAt } from '../scripts/lib/grounds/standing/across.mjs';
import { readWalls } from '../scripts/lib/grounds/standing/walls.mjs';
import { readTrails } from '../scripts/lib/grounds/standing/ways.mjs';
import { buildSite, testEnv } from './lib/countryside.mjs';
import { fileStore, withSolids, written } from './lib/grounds-shapes.mjs';

const { differ, things, lost, mapped } = bake({ check: true });
assert.deepEqual(differ, [], 'run node scripts/bake-grounds-standing.mjs');
assert.equal(things.length + Object.values(lost).flatMap(o => Object.values(o)).reduce((a, b) => a + b, 0), mapped, 'each one is counted');
const all = written('standing', decodeThing);
assert.equal(all.length, things.length);
assert(all.length > 12000, `${all.length} things`);
assert.equal(new Set(all.map(s => s.k)).size, all.length, 'every key is there once');
for (const kind of KINDS) assert(all.some(s => s.kind === kind), `${kind} is somewhere`);

// ---- on free ground ----

const GATES = new Set(['leaves', 'slide', 'wicket', 'chain', 'bar']);
const ACROSS = new Set([...GATES, 'arm', 'limit']);
const [walls, trails] = [readWalls(), readTrails()];
const lift = JSON.parse(readFileSync(new URL('../public/data/lift-gates.json', import.meta.url))).s;
let [onRoads, inWalls] = [0, 0];
for (const s of all) {
  const label = `${s.kind} at ${s.x}, ${s.z}`;
  assert(Math.hypot(s.x, s.z) > 11000 && s.r < 40, label);
  const place = placer(s.x, s.z, s.yaw);
  if (ACROSS.has(s.kind)) {
    if (s.notes & NOTE.wall) {
      inWalls++;
      const [wall] = walls.near(s.x, s.z, .3);
      assert(wall && wall.piece.high < s.high && wall.piece.wide < s.deep + .1, `${label}: covers its wall`);
    }
    for (const e of [-1, 1]) {
      const post = place(e * (s.wide / 2 + (s.kind === 'arm' ? .35 : .1)));
      if (s.kind !== 'arm' || e > 0) assert(!onBuilding(...post) && !onRail(...post, 2), `${label}: a post on something`);
      if (s.kind !== 'arm' || e > 0) assert(!onRoad(...post, 0), `${label}: a post on a road`);
    }
    // whatever has a road of the game running through it stands open
    const across = Array.from({ length: 9 }, (_, i) => place((i / 8 - .5) * s.wide * .96));
    if (!across.some(p => roadAt(...p)) && !(GATES.has(s.kind) && !(s.notes & NOTE.wall) && trails(s.x, s.z, 3))) continue; // a wall stands there without its gate too
    onRoads++;
    assert(s.kind === 'limit' || s.notes & NOTE.open, `${label}: shuts a road or trail`);
    continue;
  }
  if (s.outline) {
    for (const [u, v] of s.outline) assert(!onBuilding(s.x + u, s.z + v) && !onRoad(s.x + u, s.z + v), `${label}: its basin on something`);
    continue;
  }
  const round = ['basin', 'pavement', 'tap', 'hydrant', 'pavilion'].includes(s.kind) ? .7 : 1; // the corners of a square lie outside a circle
  const [w, d] = [s.wide / 2 * round, s.deep / 2 * round];
  const n = s.kind === 'bollards' ? Math.max(1, Math.round(s.wide / 1.5)) : 2;
  for (let i = 0; i <= n; i++) {
    for (const v of [-d, 0, d]) {
      const p = place((i / n * 2 - 1) * w, v * .9);
      assert(!onBuilding(...p) && !onRoad(...p) && !onRail(...p, 2), `${label}: on something`);
    }
  }
}
assert(onRoads > 300 && inWalls > 300, `${onRoads} on roads, ${inWalls} in walls`);
for (const s of all) if (s.kind === 'arm') for (let i = 0; i < lift.length; i += 2) assert(Math.hypot(lift[i] - s.x, lift[i + 1] - s.z) > 8, 'none is drawn by the layer of Seoul too');

// no two in one another
const squares = new Map();
for (const s of all) {
  const k = Math.floor(s.x / 20) + ',' + Math.floor(s.z / 20);
  squares.set(k, [...(squares.get(k) || []), s]);
}
const size = s => (ACROSS.has(s.kind) ? .3 : Math.min(s.wide, s.deep) / 2);
for (const s of all) {
  const [i, j] = [Math.floor(s.x / 20), Math.floor(s.z / 20)];
  for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const o of squares.get((i + a) + ',' + (j + b)) || []) if (o !== s) assert(Math.hypot(o.x - s.x, o.z - s.z) >= size(o) + size(s), `${s.kind} in ${o.kind} at ${s.x}, ${s.z}`);
}

// ---- the store and what is in view ----

const { store, asked } = fileStore('standing', decodeThing);
const env = await testEnv({ day: 150 });
const arm = all.find(s => s.kind === 'arm' && !(s.notes & NOTE.open));
const look = d => theme.sites(store, arm.x + d, arm.z, theme.R, env);
for (let i = 0; i < 2; i++) {
  look(60);
  await new Promise(done => setTimeout(done, 40));
}
const seen = look(60).find(s => s.k === arm.k);
assert(seen && seen.version === 0 && look(3).includes(seen) && seen.version === 1, 'the same object, to be built anew');
assert(asked.length <= 5);
assert.deepEqual(theme.away(store), []);

const own = withSolids(theme);
let densest = 0;
const blocks = new Map();
for (const s of all) {
  const k = Math.floor(s.x / 170) + ',' + Math.floor(s.z / 170);
  blocks.set(k, [...(blocks.get(k) || []), s]);
}
for (const [first] of [...blocks.values()].sort((a, b) => b.length - a.length).slice(0, 6)) {
  let n = 0;
  for (const s of theme.sites({ near: (x, z, r) => all.filter(o => Math.hypot(o.x - x, o.z - z) < r + o.r) }, first.x, first.z, theme.R, env)) {
    const { tris } = buildSite(own, s, env);
    n += tris[0] + (Math.hypot(s.x - first.x, s.z - first.z) - s.r < theme.FINE ? tris[1] : 0);
  }
  densest = Math.max(densest, n);
}
assert(densest < 10000, `${densest} triangles where most stand`);
console.log(`[OK] ${all.length} standing things, ${onRoads} open on roads and trails, ${inWalls} gates in walls, densest view ${densest} triangles`);
