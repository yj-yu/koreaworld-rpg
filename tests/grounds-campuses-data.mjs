// The things on the campuses of the map as they are written: whole rows, nothing on a building, a road, a rail or a pitch, one gate for a school, entrances left open
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { FLAT, NAMES, TREES, boxOf, pack, treesOf, unpack } from '../public/grounds/campuses/format.js';
import { TILE, decodeTile, tileName } from '../public/grounds/format.js';
import { onBuilding, onRail, onRoad } from '../scripts/lib/grounds/clear.mjs';
import { createDrawn } from '../scripts/lib/grounds/barriers/drawn.mjs';
import { checkCampusGates } from './lib/campus-gates.mjs';

const DIR = new URL('../public/data/grounds/', import.meta.url);
const tiles = JSON.parse(readFileSync(new URL('index.json', DIR))).groups.campuses;
const all = [];
let bytes = 0;
const twice = [];
for (let i = 0; i < tiles.length; i += 2) {
  const file = new URL(tileName('campuses', tiles[i], tiles[i + 1]), DIR);
  assert(statSync(file).size < 170000, `${file} is small enough to be fetched on the way`);
  bytes += statSync(file).size;
  const keys = new Set();
  for (const row of decodeTile(new Uint8Array(readFileSync(file)))) {
    const s = unpack(row, tiles[i] * TILE + row[0] / 10, tiles[i + 1] * TILE + row[1] / 10);
    assert.deepEqual(pack(s), row.slice(2), 'a row comes back');
    if (keys.has(s.k)) twice.push(s.k);
    keys.add(s.k);
    assert(s.r < 26, `${s.k}: ${s.r} m`);
    all.push(s);
  }
}
assert.deepEqual(twice, [], 'no two sites have one key');
const count = Object.groupBy(all, s => s.kind);
await checkCampusGates(count.leaves);
const FEW = new Set(['canopy']); // nearly every hospital with emergencies has its roof from the game
for (const name of NAMES) assert(count[name]?.length > (FEW.has(name) ? 2 : 10), `${name}: ${count[name]?.length || 0}`);
assert(all.length > 200000 && all.length < 320000, String(all.length));
assert(all.every(s => s.kind !== 'row' || (TREES[s.tree] && s.count > 0 && (s.count < 2 || s.long / (s.count - 1) > 5.9))), 'trees stand apart');

// ---- what stands does so on open ground. One of three is asked, all of the large ones ----

const drawn = createDrawn();
const LARGE = new Set(['slide', 'leaves', 'portal', 'booth', 'platform', 'poles', 'canopy', 'oxygen', 'pagoda', 'tower', 'grotto', 'bus', 'ambulance', 'shade']);
const GATE = new Set(['slide', 'leaves', 'portal']); // a road may run through them
const wrong = {};
let asked = 0;
const miss = (s, why) => {
  const k = `${s.kind} ${why}`;
  wrong[k] = (wrong[k] || 0) + 1;
};
all.forEach((s, i) => {
  if (i % 3 && !LARGE.has(s.kind)) return;
  asked++;
  const [w, d] = boxOf(s);
  const [sin, cos] = [Math.sin(s.yaw), Math.cos(s.yaw)];
  const at = (u, v) => [s.x + cos * u + sin * v, s.z - sin * u + cos * v];
  const places = s.kind === 'row' ? treesOf(s).map(u => [u, 0]) : GATE.has(s.kind) ? [[-s.wide / 2 - .35, 0], [s.wide / 2 + .35, 0]]
    : [[0, 0], ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * (w / 2 - .1), b * (d / 2 - .1)])];
  for (const [u, v] of places) {
    const p = at(u, v);
    const why = onBuilding(...p) ? 'on a building' : onRoad(...p) ? 'on a road' : onRail(...p, 1.5) ? 'on a rail' : !FLAT.has(s.kind) && drawn(...p) ? 'on a pitch' : null;
    if (why) {
      miss(s, why);
      break;
    }
  }
});
const bad = Object.values(wrong).reduce((a, b) => a + b, 0);
assert(asked > 90000, String(asked));
assert(bad < asked * .002, `${bad} of ${asked}: ${JSON.stringify(wrong)}`);
console.log(`[OK] campuses: ${all.length} things in ${tiles.length / 2} tiles of ${(bytes / 1e6).toFixed(2)} MB, ${asked} looked at, ${bad} wrong`, wrong);
