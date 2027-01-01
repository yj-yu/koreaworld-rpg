// Litter bins on the streets of Seoul (public/data/seoul-street-bins.json, scripts/build-seoul-street-bins.py): inside their tiles, off
// every carriageway, never two in one spot, and people find the openings of the drawn ones.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';
import { BINS, openings } from '../public/interact/bins.js';

const root = new URL('../', import.meta.url), { tiles, n, src } = JSON.parse(readFileSync(new URL('public/data/seoul-street-bins.json', root), 'utf8')), files = JSON.parse(readFileSync(new URL('public/data/rooftop-props-meta.json', root), 'utf8')).files;
assert.match(src, /OA-15069.*estimated/); assert.ok(n > 2500 && n < 6851, 'most of the places in the list, none made up'); for (const name in BINS) assert.ok(files.includes(name), name);
let count = 0, on = 0, checked = 0;
for (const [key, t] of Object.entries(tiles)) {
  const [tx, tz] = key.split(',').map(Number), at = []; assert.equal(t.length % 3, 0);
  for (let i = 0; i < t.length; i += 3) { assert.ok(t[i] >= 0 && t[i] <= 5000 && t[i + 1] >= 0 && t[i + 1] <= 5000 && t[i + 2] >= 0 && t[i + 2] < 360, key); at.push([tx * 500 + t[i] / 10, tz * 500 + t[i + 1] / 10]); }
  count += at.length; for (const [i, a] of at.entries()) for (const b of at.slice(i + 1)) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 3.8, 'two in one spot ' + a);
  const f = new URL(`public/chunks/c_${tx}_${tz}.bin`, root); if (!existsSync(f)) continue; const b = readFileSync(f), { roads } = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), true);
  for (const [x, z] of at) {
    checked++; let gap = 99;
    for (const { pts: p, w } of roads) for (let i = 0; i + 3 < p.length; i += 2) { const ux = p[i + 2] - p[i], uz = p[i + 3] - p[i + 1], k = Math.max(0, Math.min(1, ((x - p[i]) * ux + (z - p[i + 1]) * uz) / (ux * ux + uz * uz || 1))); gap = Math.min(gap, Math.hypot(p[i] + ux * k - x, p[i + 1] + uz * k - z) - w / 2); }
    if (gap < .4) on++;
  }
}
assert.equal(count, n); assert.ok(checked > n * .95); assert.ok(on <= n * .01, `${on} of ${checked} on a carriageway`);
// turned by a quarter: the front looks along x, both openings lie on it
const c = 0, s = 1, bin = { count: 1, instanceMatrix: { array: [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 10, 2, 5, 1] } }, name = Object.keys(BINS)[0], found = openings(q => (q === name ? bin : null), 9, 5, 4);
assert.equal(found.length, 2); for (const o of found) { assert.ok(Math.abs(o.x - 10.2) < 1e-6 && Math.abs(o.y - 2.84) < 1e-6 && Math.abs(Math.abs(o.z - 5) - .15) < 1e-6); assert.deepEqual([o.fx, o.fz], [1, 0]); }
assert.equal(openings(() => bin, 30, 5, 4).length, 0);
console.log('street bins ok:', n, 'places,', on, 'of', checked, 'near a carriageway');
