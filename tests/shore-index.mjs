// node tests/shore-index.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { make } from '../public/props/promenades.js';
import { indexShore, blocksWall, SLIPS } from '../public/props/sea-walls.js';
import { BEACH_KEEP } from '../public/props/beach-keep.js';
import { MAINLAND_KEEP } from '../public/props/mainland-beach-keep.js';

const tile = x => Math.floor(x / 500);
const hit = (get, x, z) => blocksWall(get(tile(x), tile(z)), x, z);
const json = path => JSON.parse(readFileSync('public/' + path + '.json'));
const paths = make({}).linesOf(json('props/promenades'), json('traffic-ext/bike-paths'),
  json('props/seafronts'), json('props/hill-walks'), json('props/river-walks'));
const circles = [...MAINLAND_KEEP, ...BEACH_KEEP, ...SLIPS];
const lookup = indexShore(circles, paths);

// Across the old 30 m lookup margin, a 115 m clearance still applies.
for (const x of [-1040, -40, 460, 9960]) {
  const get = indexShore([[x, -40, 115]]);
  assert.ok(hit(get, x + 80, 40));
  assert.equal(hit(get, x + 115, -40), false);
  assert.equal(hit(get, x + 80, 43), false);
}
assert.equal(hit(indexShore([]), 1, 2), false);
const zero = indexShore([], [{ P: [[0, 0], [0, 0]] }]);
assert.ok(hit(zero, -3, 5));
assert.equal(hit(zero, 0, 8), false);

// A continuous line would incorrectly suppress walls between discrete samples.
const cross = indexShore([], [{ P: [[-4, 500], [4, 500]] }]);
assert.ok(hit(cross, 0, 507.99));
assert.equal(hit(cross, 2, 507.99), false);
assert.equal(hit(cross, 12, 500), false);
assert.ok(hit(cross, -11.99, 500));
let samples = 0, segments = 0;
for (const { P } of paths) {
  for (let i = 1; i < P.length; i++) {
    const [a, b] = P[i - 1], [u, v] = P[i];
    const get = indexShore([], [{ P: [P[i - 1], P[i]] }]);
    const n = Math.max(1, Math.ceil(Math.hypot(u - a, v - b) / 4));
    const points = [];
    segments++;
    for (let j = 0; j <= n; j++) {
      const x = a + (u - a) * j / n, z = b + (v - b) * j / n;
      points.push([x, z]);
      assert.ok(hit(lookup, x, z));
      samples++;
    }
    for (const t of [-.05, 0, .37, .5, 1, 1.04]) {
      const x = a + (u - a) * t, z = b + (v - b) * t;
      for (const d of [-8.01, -7.99, 0, 7.99, 8.01]) {
        const expected = points.some(([px, pz]) => Math.hypot(px - x, pz - (z + d)) < 8);
        assert.equal(hit(get, x, z + d), expected);
      }
    }
  }
}
for (const [x, z, r = 8] of circles) {
  assert.ok(hit(lookup, x, z));
  assert.ok(hit(lookup, x - r + .001, z));
  assert.ok(hit(lookup, x, z + r - .001));
}
assert.ok(samples > segments && segments > 0 && circles.length > 0);
console.log({ paths: paths.length, segments, samples, circles: circles.length });
