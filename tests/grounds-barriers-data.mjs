// Walls and fences outside Seoul as they are written: every piece keeps off the roads, footpaths, railways and buildings of the game, what is shown at once
// stays small, and the bake answers the same for Jeju, which nothing else borders. Ways out of yards: grounds-barriers-yards.mjs.
// All of the bake again takes some minutes: node scripts/bake-grounds-barriers.mjs --check
import assert from 'node:assert/strict';
import * as theme from '../public/grounds/barriers/theme.js';
import { KINDS, NOTE, decodeBarrier, packBarrier } from '../public/grounds/barriers/format.js';
import { TILE, tileOf } from '../public/grounds/format.js';
import { createStore } from '../public/grounds/store.js';
import { inOrder, middle, pieces } from '../scripts/bake-grounds-barriers.mjs';
import { createAround, fromHouse, fromRoad } from '../scripts/lib/grounds/barriers/around.mjs';
import { sample } from '../scripts/lib/grounds/barriers/clip.mjs';
import { createElsewhere } from '../scripts/lib/grounds/barriers/elsewhere.mjs';
import { lengthOf } from '../scripts/lib/grounds/shapes.mjs';
import { readGrounds } from '../scripts/lib/grounds/source.mjs';
import { barrierSites, barrierTiles, read } from './lib/grounds-barriers.mjs';
import { buildSite, testEnv } from './lib/countryside.mjs';

const tiles = barrierTiles();
const all = barrierSites(tiles);
assert(all.length > 60000, `${all.length} pieces`);
assert.equal(new Set(all.map(s => s.k)).size, all.length, 'every key is there once');

// ---- on free ground ----

const crosses = ([ax, az], [bx, bz], q) => {
  const side = (px, pz, sx, sz, tx, tz) => (tx - sx) * (pz - sz) - (tz - sz) * (px - sx);
  return side(ax, az, q.ax, q.az, q.bx, q.bz) * side(bx, bz, q.ax, q.az, q.bx, q.bz) < 0 && side(q.ax, q.az, ax, az, bx, bz) * side(q.bx, q.bz, ax, az, bx, bz) < 0;
};
const [around, elsewhere] = [createAround(), createElsewhere()];
for (const s of all) {
  const label = `${s.name} at ${s.points[0]}`;
  assert(s.points.length >= 2 && s.high >= .3 && s.high <= 12 && s.r < 21, label);
  assert(lengthOf(s.points) > .9 && lengthOf(s.points) < 37, `${label}: ${lengthOf(s.points)} m`);
  assert(Math.hypot(s.x, s.z) > 11000, `${label}: in Seoul`);
  const roads = around.near('roads', s.x, s.z, s.r);
  for (let i = 1; i < s.points.length; i++) for (const q of roads) assert(q.bridge || !crosses(s.points[i - 1], s.points[i], q), `${label}: crosses a road`);
  for (const [x, z] of sample(s.points, 1)) {
    const here = around.at(x, z);
    for (const q of here.roads) if (!q.bridge) assert(fromRoad(q, x, z) > q.half + .15, `${label}: on a road of class ${q.c}`);
    for (const q of here.rails) assert(fromRoad(q, x, z) > 2.2, `${label}: on a railway`);
    for (const h of here.houses) {
      if (Math.hypot(h.x - x, h.z - z) > 150) continue;
      const { inside, d } = fromHouse(h, x, z);
      assert(!inside || d < .5, `${label}: ${d.toFixed(1)} m inside a building`);
    }
  }
  const why = elsewhere(...s.points[0], s.name === 'rampart');
  assert(!why || elsewhere(s.points[0][0] + .3, s.points[0][1] + .3) === null || elsewhere(s.points[0][0] - .3, s.points[0][1] - .3) === null, `${label}: ${why} is drawn there`);
}
// ---- the same again on Jeju ----

const JEJU = 440000;
const again = pieces(readGrounds('barriers').items.filter(s => s.points[0][1] > JEJU)).pieces.map(p => {
  const [x, z] = middle(p.points);
  return JSON.stringify([tileOf(x), tileOf(z), ...packBarrier(p, x, z)]);
});
const written = tiles.flatMap(({ gx, gz, rows }) => rows.filter(row => row[1] / 10 + gz * TILE > JEJU).map(row => JSON.stringify([gx, gz, ...row.slice(2)])));
assert(written.length > 5000);
assert.deepEqual(again.sort(), written.sort(), 'run node scripts/bake-grounds-barriers.mjs');
assert.deepEqual(inOrder([{ id: 'b', kind: 'fence', points: [[0, 0]] }, { id: 'a', kind: 'fence', points: [[0, 0]] }, { id: 'c', kind: 'wall', points: [[1, 1]] }]).map(l => l.id), ['c', 'a', 'b']);
// ---- in view ----

const env = await testEnv({ H: (x, z) => 20 + 2 * Math.sin(x / 60) * Math.cos(z / 70) });
const squares = new Map();
for (const s of all) {
  const k = Math.floor(s.x / 130) + ',' + Math.floor(s.z / 130);
  squares.set(k, [...(squares.get(k) || []), s]);
}
const triangles = ([first]) => {
  let n = 0;
  for (const s of all) {
    const d = Math.hypot(s.x - first.x, s.z - first.z) - s.r;
    if (d >= theme.R) continue;
    const { tris } = buildSite({ build: (q, e, out) => theme.build(q, e, Object.assign(out, { coll: [] })) }, s, env);
    n += tris[0] + (d < theme.FINE ? tris[1] : 0);
  }
  return n;
};
const byNumber = [...squares.values()].sort((a, b) => b.length - a.length);
const densest = Math.max(...byNumber.slice(0, 6).map(triangles));
const some = Array.from({ length: 15 }, (_, i) => triangles(byNumber[Math.floor(byNumber.length * (i + .5) / 15)])).sort((a, b) => a - b);
assert(some[7] < 3500 && densest < 14000, `${some[7]} triangles in view beside a wall, ${densest} where most are; the shared mesh takes the nearest 10,000`);

// ---- the store ----

const asked = [];
const store = createStore('barriers', decodeBarrier, { indexTile: theme.indexTile, get: async name => {
  asked.push(name);
  return name.endsWith('.json') ? JSON.parse(read(name)) : new Uint8Array(read(name));
} });
const hedge = all.find(s => s.name === 'hedge');
const look = day => theme.sites(store, hedge.x, hedge.z, 170, { day });
for (let i = 0; i < 2; i++) {
  look(10);
  await new Promise(done => setTimeout(done, 50));
}
const winter = look(10);
const same = winter.find(s => s.k === hedge.k);
assert(winter.length && same.version === 0);
assert(look(200).includes(same) && same.version === 2, 'the same object, to be built anew');
assert(winter.filter(s => s.name !== 'hedge').every(s => s.version === undefined));
assert(asked.length >= 2 && asked.length <= 5);
assert.deepEqual(theme.away(store), []);
assert.equal(store.tiles.size, 0);

const share = all.filter(s => s.notes & NOTE.kind).length / all.length;
assert(KINDS.every(k => all.some(s => s.name === k.name)), 'every kind is somewhere');
console.log(`[OK] ${all.length} pieces, ${some[7]} triangles in view in the middle and ${densest} at most, ${Math.round(all.reduce((n, s) => n + lengthOf(s.points), 0) / 1000)} km, kind estimated of ${Math.round(share * 100)} %`);
