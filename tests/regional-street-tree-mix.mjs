// The species shares of roads no survey covers (public/props/regional-trees/mix.js) are what the kept surveys count.
// Run: node tests/regional-street-tree-mix.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { unpackSquares } from '../scripts/lib/regional-trees/reduced.mjs';
import { counted, mixOf } from '../public/props/regional-trees/mix.js';

const regions = JSON.parse(readFileSync('public/data/korea-atlas.json', 'utf8')).regions.map(([sido, sigungu, lat, lon]) => ({ sido, sigungu, at: xz(lon, lat) }));

// shares are shares, for every region the game knows and for none
for (const r of [...regions, null]) { const m = mixOf(r); assert.equal(m.length, 3); assert.ok(m.every(v => v >= 0) && Math.abs(m[0] + m[1] + m[2] - 1) < 1e-9, JSON.stringify(r)); }
assert.deepEqual(mixOf({ sido: '전남', sigungu: '담양군' }), [.1, .3, .6], 'a town known for one tree comes before its province');
for (const sido of counted) assert.ok(regions.some(r => r.sido === sido), `${sido} is a province of the atlas`);

// one square in twenty, its province by the nearest region of the game. The kept data has one species per 10 m square and borders blur, so 8 points of slack
const sum = {};
for (const s of JSON.parse(readFileSync('data/regional-street-trees/sources.json', 'utf8'))) unpackSquares(readFileSync(`data/regional-street-trees/${s.id}.bin`)).forEach((t, i) => {
  if (i % 20) return;
  let best, d = Infinity;
  for (const q of regions) { const e = (q.at[0] - t.x) ** 2 + (q.at[1] - t.z) ** 2; if (e < d) { d = e; best = q; } }
  (sum[best.sido] ||= [0, 0, 0])[t.code === 1 ? 0 : t.code === 3 ? 2 : 1]++;
});
const seen = {};
for (const sido of counted) {
  const v = sum[sido] || [0, 0, 0], n = v[0] + v[1] + v[2], mix = mixOf({ sido });
  assert.ok(n > 100, `${sido}: ${n} squares`);
  seen[sido] = v.map(c => +(c / n).toFixed(2));
  seen[sido].forEach((c, i) => assert.ok(Math.abs(c - mix[i]) <= .08, `${sido}: table ${mix}, survey ${seen[sido]}`));
}
console.log('[PASS] regional-street-tree-mix | shares in the kept squares ' + JSON.stringify(seen));
