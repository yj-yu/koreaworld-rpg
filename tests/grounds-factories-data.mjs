// All rows of the factory yards against the map: nothing on a building, road, path or rail, things apart from each other, and a lane of 6 m that a lorry reaches from the road
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TILE, decodeTile, tileName } from '../public/grounds/format.js';
import { NAMES, OVER, boxOf, decode, finish, pack, unpack } from '../public/grounds/factories/format.js';
import { AREAS } from '../public/industry/places.js';
import { inPoly } from '../scripts/lib/korea-cells.mjs';
import { onBuilding, onRail, onRoad } from '../scripts/lib/grounds/clear.mjs';
import { groundIn } from '../scripts/lib/grounds/factories/halls.mjs';
import { createYard } from '../scripts/lib/grounds/factories/yard.mjs';
import { meet } from '../scripts/lib/grounds/pits/plot.mjs';
import { placer } from '../scripts/lib/grounds/shapes.mjs';

const DATA = new URL('../public/data/grounds/', import.meta.url);
const tiles = JSON.parse(readFileSync(new URL('index.json', DATA))).groups.factories;
const all = [];
const squares = new Map(); // of 100 m
const key = (x, z) => Math.floor(x / 100) + ',' + Math.floor(z / 100);
const count = {};
for (let i = 0; i < tiles.length; i += 2) {
  const keys = new Set();
  for (const row of decodeTile(new Uint8Array(readFileSync(new URL(tileName('factories', tiles[i], tiles[i + 1]), DATA))))) {
    const s = unpack(row, tiles[i] * TILE + row[0] / 10, tiles[i + 1] * TILE + row[1] / 10);
    assert.deepEqual(pack(s), row.slice(2), 'a row comes back');
    if (all.length % 40 === 0) {
      const { r, ...late } = finish(decode(row, s.x, s.z));
      const { r: now, ...whole } = s;
      assert(Math.abs(r - now) < 1e-9);
      assert.deepEqual(late, whole, 'the same thing in two steps');
    }
    assert(!keys.has(s.k), `no two sites have one key: ${s.k}`);
    keys.add(s.k);
    [s.w, s.d] = boxOf(s);
    count[s.kind] = (count[s.kind] || 0) + 1;
    const k = key(s.x, s.z);
    if (!squares.has(k)) squares.set(k, []);
    squares.get(k).push(s);
    all.push(s);
  }
}
assert(all.length > 150000 && all.length < 300000, String(all.length));
for (const name of NAMES) assert(count[name] > 100, `${name} stands ${count[name]} times`);

// ---- on the map ----

const works = Object.values(AREAS).flat();
let looked = 0;
all.forEach((s, i) => {
  const what = `${s.kind} at ${s.x}, ${s.z}`;
  assert(Math.hypot(s.x, s.z) > 13000 - 700, what);
  assert(!works.some(P => inPoly(s.x, s.z, P)), `${what} in an industrial complex that the game draws`);
  if (i % 3) return;
  const place = placer(s);
  // every few metres of every third one, a dock from its front, as its back touches the wall
  const back = s.kind === 'dock' ? .2 : -.5;
  const n = Math.max(1, Math.ceil(s.w / 5));
  const m = Math.max(1, Math.ceil(s.d / 5));
  for (let a = 0; a <= n; a++) {
    for (let b = 0; b <= m; b++) {
      const p = place((a / n - .5) * s.w, (back + (.5 - back) * b / m) * s.d);
      looked++;
      assert(!onBuilding(...p), `${what} in a building`);
      assert(!onRoad(...p, 0, 9), `${what} on a road or path`);
      assert(!onRail(...p), `${what} on a rail`);
    }
  }
});

// ---- beside each other ----

const PAIRS = new Set(['dock lorry']); // a lorry stands with its back to the dock
let doubled = 0;
for (const s of all) {
  if (OVER.has(s.kind)) continue;
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      for (const o of squares.get(key(s.x + i * 100, s.z + j * 100)) || []) {
        if (o === s || OVER.has(o.kind) || PAIRS.has([s.kind, o.kind].sort().join(' '))) continue;
        if (Math.hypot(o.x - s.x, o.z - s.z) > s.r + o.r || !meet(s, o, 0)) continue;
        if (o.kind === 'fence' && s.kind === 'fence') continue; // they join at a corner
        doubled++;
        assert(doubled < 1, `${s.kind} in ${o.kind} at ${s.x}, ${s.z}`);
      }
    }
  }
}

// ---- lanes: seen anew from the rows and the map, 40 yards spread over the country ----

const HALF = 330; // metres of the land that is looked at round each
const docks = all.filter(s => s.kind === 'dock' || s.kind === 'boxes' || s.kind === 'steel' || s.kind === 'coils');
let reached = 0;
const TRIED = 40;
for (let n = 0; n < TRIED; n++) {
  const one = docks[Math.floor((n + .5) / TRIED * docks.length)];
  const box = [one.x - HALF, one.z - HALF, one.x + HALF, one.z + HALF];
  const yard = createYard(box, [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]]);
  yard.map(groundIn(box));
  for (let x = box[0]; x < box[2] + 100; x += 100) {
    for (let z = box[1]; z < box[3] + 100; z += 100) for (const o of squares.get(key(x, z)) || []) if (!OVER.has(o.kind)) yard.fill(o);
  }
  yard.reach();
  // a dock is left by the lorry that stands before it
  const lorry = one.kind === 'dock' && (squares.get(key(one.x, one.z)) || []).find(o => o.kind === 'lorry' && Math.hypot(o.x - one.x, o.z - one.z) < 14);
  if (yard.comes(lorry || one)) reached++;
}
assert(reached >= TRIED * .9, `a lorry reaches ${reached} of ${TRIED}`);

console.log(`[PASS] ${all.length} things in ${tiles.length / 2} tiles, ${looked} places on none of the map, lorries reach ${reached} of ${TRIED}`);
