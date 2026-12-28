// The surveyed street trees outside Seoul are what the kept surveys and the game's roads give, and where in the country there are any.
// Run: node tests/regional-street-tree-bake.mjs. The whole country byte for byte: node scripts/bake-regional-street-trees.mjs --check
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { plant } from '../scripts/lib/regional-trees/plant.mjs';
import { unpackSquares } from '../scripts/lib/regional-trees/reduced.mjs';
import { TILE, decodeTrees, tileId } from '../public/props/regional-trees/codec.js';

const kept = JSON.parse(readFileSync('data/regional-street-trees/sources.json')), surveys = kept.map(s => unpackSquares(readFileSync(`data/regional-street-trees/${s.id}.bin`)));
kept.forEach((s, i) => { assert.equal(surveys[i].length, s.squares); assert.ok(s.trees >= s.squares && s.rows >= s.trees); assert.equal(s.license, '이용허락범위 제한 없음'); });
const trees = surveys.flat(), tile = b => decodeTrees(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
assert.ok(trees.every(t => t.code >= 1 && t.code <= 5));

// Two tiles made anew: Dongseongno in Daegu and Wondong in Yangsan. Roads are mended every week, so a few squares may move before the next bake.
for (const [lat, lon] of [[35.8714, 128.5943], [35.4282, 128.9468]]) {
  const id = tileId(...xz(lon, lat)), [gx, gz] = id.split('_').map(Number);
  const part = trees.filter(t => t.x > gx * TILE - 60 && t.x < (gx + 1) * TILE + 60 && t.z > gz * TILE - 60 && t.z < (gz + 1) * TILE + 60);
  const made = plant(part).tiles.get(id), again = plant(part).tiles.get(id), file = readFileSync(`public/data/regional-street-trees/${id}.bin`);
  assert.equal(Buffer.compare(made, again), 0, 'the same trees and roads give the same bytes');
  const a = tile(made), b = tile(file);
  let same = 0, all = 0;
  for (let x = gx * TILE + 12; x < (gx + 1) * TILE; x += 25) for (let z = gz * TILE + 12; z < (gz + 1) * TILE; z += 25) { const p = a(x, z), q = b(x, z); if (p >= 0 || q >= 0) { all++; if (p === q) same++; } }
  assert.ok(all > 1000 && same > all * .97, `${id}: ${same} of ${all} squares, run scripts/bake-regional-street-trees.mjs`);
}

// Provinces by the nearest city or county seat
const { rows } = JSON.parse(readFileSync('data/gov/korea-sigungu-2025.json')), seats = rows.map(r => ({ name: r[0], sido: r[1], at: xz(r[6][1], r[6][0]) }));
const by = {};
for (const t of trees.filter((_, i) => i % 10 === 0)) {
  let best = null, d = Infinity;
  for (const s of seats) { const q = (s.at[0] - t.x) ** 2 + (s.at[1] - t.z) ** 2; if (q < d) { d = q; best = s; } }
  by[best.sido] = (by[best.sido] || 0) + 10;
}
for (const sido of ['경기도', '경상남도', '경상북도', '대구광역시', '충청남도', '충청북도']) assert.ok(by[sido] > 20000, `${sido} ${by[sido]}`);
assert.ok(Object.keys(by).length >= 12);
console.log('[PASS] regional-street-tree-bake | 10 m squares with a surveyed tree, by province: ' + Object.entries(by).sort((a, b) => b[1] - a[1]).map(e => e.join(' ')).join(', '));
