// The grass under the mapped orchards and meadows: up to date, no farmland and no wood is left where trees are planted, and the guessed farms give way there
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { treesOf, unpack } from '../public/grounds/orchards/format.js';
import { FRUITS } from '../public/grounds/orchards/fruits.js';
import { placer } from '../scripts/lib/grounds/shapes.mjs';
import { GRASS, MARGIN, points, paint } from '../scripts/paint-orchards-ground.mjs';
import { written } from './lib/grounds-shapes.mjs';

const square = (x, z, h) => [[x - h, z - h], [x + h, z - h], [x + h, z + h], [x - h, z + h]];
const small = points([{ kind: 'orchard', points: square(60000, 120000, 25) }]);
assert.equal(small.get('6000,12000'), GRASS);
assert([...small.keys()].every(k => k.split(',').every((v, i) => Math.abs(v * 10 - [60000, 120000][i]) <= 25 + MARGIN)));

const now = paint({ check: true });
assert.equal(now.changed, 0, 'run node scripts/paint-orchards-ground.mjs');
assert(now.missing === 0 && now.counts[GRASS] > 1e6, JSON.stringify(now));

// farmland.js, jeju-fields.js, the paddies and the dry fields ask for land cover 11, which a painted point is not
const farm = fs.readFileSync(new URL('../public/nature/farmland.js', import.meta.url), 'utf8');
assert(farm.includes('cover === FARMLAND ||') && farm.includes('env.cover(t.x, t.z) === FARMLAND'));

const N = 1600;
const tiles = new Map();
const classAt = (x, z) => {
  const [i, j] = [x, z].map(v => Math.round(v / 10));
  const [gx, gz] = [i, j].map(v => Math.floor(v / N));
  const k = gx + '_' + gz;
  if (!tiles.has(k)) tiles.set(k, zlib.inflateRawSync(fs.readFileSync(new URL(`../public/korea/sg_${k}.bin`, import.meta.url))));
  return tiles.get(k)[8 + (j - gz * N) * N + i - gx * N];
};
let [all, free] = [0, 0];
written('orchards', unpack).forEach((s, i) => {
  if (s.kind !== 'rows' || i % 5) return;
  const row = s.rows[s.rows.length >> 1];
  const trees = treesOf(s, row, FRUITS[s.fruit].step);
  all++;
  if (classAt(...placer(s)(trees[trees.length >> 1], row.v))) free++;
});
assert(free > all * .97, `${free} of ${all} trees stand on painted ground`);
console.log(`[PASS] grass under orchards and meadows: ${now.counts[GRASS]} points, ${free} of ${all} trees on painted ground`);
