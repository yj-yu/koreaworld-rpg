// Footpaths from the porches of the new estates to the nearest way (scripts/add-estate-paths.mjs)
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-format.js';
import { stationSignature } from '../public/structs/road-paint.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url)), { hypot, floor } = Math;
execFileSync('node', ['scripts/add-estate-paths.mjs', '--check'], { cwd: new URL('..', import.meta.url) });
const chunks = JSON.parse(read('public/chunks/manifest.json')).chunks, ours = r => r.c === 7 && Math.abs(r.w - 2.4) < .01;
const tile = new Map(), at = (x, z) => { const k = floor(x / 500) + ',' + floor(z / 500); if (!tile.has(k)) tile.set(k, chunks[k] ? decodeChunk(read('public/chunks/' + chunks[k].file)) : { roads: [], buildings: [] }); return tile.get(k); };
const inside = (x, z, P) => { let hit = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) hit = !hit; return hit; };
const cuts = (a, b, c, d) => { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };

let inner = 0, paths = 0, length = 0, crossed = 0; const inTile = new Map();
for (const key of Object.keys(chunks)) {
  const [tx, tz] = key.split(',').map(Number), ch = at(tx * 500 + 1, tz * 500 + 1), own = ch.roads.filter(ours);
  tile.delete(key); inner += ch.roads.filter(r => r.c === 7 && Math.abs(r.w - 2.5) < .01).length;
  if (!own.length) continue;
  inTile.set(key, own.length);
  for (const r of own) {
    paths++;
    for (let i = 0; i + 3 < r.pts.length; i += 2) {
      const a = [r.pts[i], r.pts[i + 1]], b = [r.pts[i + 2], r.pts[i + 3]], l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l);
      length += l;
      for (let k = i ? 0 : Math.min(n, 3); k <= n; k++) {
        const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n;
        assert.ok(!at(x, z).buildings.some(o => inside(x, z, o.pts)), `path in ${key} runs through a building at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      }
      for (const o of ch.roads) if (o.c !== 7 && !(o.flags & 1))
        for (let j = 0; j + 3 < o.pts.length; j += 2) if (cuts(a, [b[0] - (b[0] - a[0]) / (l || 1) * .2, b[1] - (b[1] - a[1]) / (l || 1) * .2], [o.pts[j], o.pts[j + 1]], [o.pts[j + 2], o.pts[j + 3]])) { crossed++; if (process.argv.includes('--list')) console.log(key, 'class', o.c, 'width', o.w, a.map(Math.round), b.map(Math.round)); }
    }
  }
}
assert.ok(paths > 1200 && length / paths < 60, `${paths} paths, ${length.toFixed(0)} m`);
assert.ok(inner > 800, inner + ' footways of the map get block paving');
assert.equal(crossed, 0, 'a path ends at a street and does not cross it');
// The paths must not switch off the surveyed crossings of the same tile
const some = { stops: [], crossings: [] }, roads = [{ c: 2, w: 12, flags: 0, pts: [0, 0, 50, 0] }];
assert.equal(stationSignature({ roads: [...roads, { c: 7, w: 2.4, flags: 0, pts: [5, 9, 5, 20] }] }, some), stationSignature({ roads }, some));
assert.notEqual(stationSignature({ roads: [...roads, { c: 7, w: 2.6, flags: 0, pts: [5, 9, 5, 20] }] }, some), stationSignature({ roads }, some));
const foot = w => stationSignature({ roads: [...roads, { c: 7, w, flags: 0, pts: [5, 9, 5, 20] }] }, some);
assert.equal(foot(2.5), foot(2.6), 'paving a footway leaves the surveyed crossings on');
console.log(`[PASS] ${paths} paths, ${(length / 1000).toFixed(1)} km in ${inTile.size} tiles`);
