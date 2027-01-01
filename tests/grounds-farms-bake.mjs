// The bake of the farms answers the committed tiles, for a part of the country: all of it takes a minute of computing. And the bare earth under them is painted.
import assert from 'node:assert/strict';
import { pack } from '../public/grounds/farms/format.js';
import { plan } from '../scripts/bake-grounds-farms.mjs';
import { tilesOf } from '../scripts/lib/grounds/pack.mjs';
import { paint, points } from '../scripts/paint-farms-ground.mjs';
import { SOIL } from '../scripts/paint-construction-ground.mjs';
import { farmRows } from './lib/grounds-farms.mjs';

// farms further than FAR from each other do not know of one another: a strip of land with a margin that is not compared
const [FROM, TO, FAR] = [166e3, 196e3, 4e3];
const within = z => z > FROM + FAR && z < TO - FAR;
const { things, count } = plan({ only: i => i.points[0][1] > FROM && i.points[0][1] < TO });
const text = list => list.map(s => s.join()).sort();
const made = text(tilesOf(things.filter(t => within(t.z)).map(t => ({ x: t.x, z: t.z, row: pack(t) }))).flatMap(t => t.rows.map(r => [t.gx, t.gz, ...r])));
const kept = text(tilesOf(farmRows().filter(s => within(s.z)).map(s => ({ x: s.x, z: s.z, row: pack(s.P ? { ...s, ring: s.P.map(([u, v]) => [s.x + u, s.z + v]) } : s) }))).flatMap(t => t.rows.map(r => [t.gx, t.gz, ...r])));
assert(made.length > 1500, `${made.length} rows`);
assert.deepEqual(made, kept, 'run node scripts/bake-grounds-farms.mjs');
for (const [kind, c] of Object.entries(count)) assert.equal(Object.entries(c).reduce((s, [k, n]) => s + (k === 'mapped' ? -n : n), 0), 0, `every ${kind} is kept or counted as left out`);

const square = (h, x = 0) => [[x - h, -h], [x + h, -h], [x + h, h], [x - h, h]];
assert.equal(points([square(60)], new Set(['1,1'])).get('3,3'), SOIL, 'a small farm is bare all over');
assert.equal(points([square(60)], new Set(['90,90'])).size, 0, 'one with nothing in it stays as it is');
assert.deepEqual([...points([square(300)], new Set(['3,4'])).keys()], ['3,4'], 'of a large one only what is worked');
const now = paint({ check: true });
assert.equal(now.changed, 0, 'run node scripts/paint-farms-ground.mjs');
assert(now.counts[SOIL] > 120000, JSON.stringify(now));
console.log(`[PASS] ${made.length} rows as committed, ${now.counts[SOIL]} points of bare earth`);
