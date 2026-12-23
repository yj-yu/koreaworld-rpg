// Speed humps (public/props-ext/speed-humps.js): spots along a way
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { humpSpots, underMain } from '../public/props-ext/speed-humps.js';

const way = (c, L, extra = {}) => ({ c, w: 5, pts: [[0, 0], [L, 0]], ...extra });
// school zone: about every 40 m, never within 12 m of the ends
let s = humpSpots(way(4, 200), () => true, 7);
assert.ok(s.length >= 4 && s.length <= 5, 'zone humps ' + s.length);
for (const [x, z, ux, uz] of s) { assert.ok(x >= 12 && x <= 188 && z === 0); assert.equal(ux, 1); assert.equal(uz, 0); }
for (let k = 1; k < s.length; k++) assert.ok(Math.abs(s[k][0] - s[k - 1][0] - 40) < 1e-9);
// outside zones: only class 5, at least 50 m, about 45 % of the 70 m spots
let n = 0, spots = 0;
for (let seed = 0; seed < 300; seed++) { const a = humpSpots(way(5, 300), () => false, seed); n += a.length; spots += 4; }
assert.ok(n / spots > .3 && n / spots < .55, 'share ' + (n / spots).toFixed(2));
for (let seed = 0; seed < 50; seed++) {
  assert.equal(humpSpots(way(4, 300), () => false, seed).length, 0, 'class 4 outside zones: none');
  assert.equal(humpSpots(way(5, 45), () => false, seed).length, 0, 'short way: none');
  assert.equal(humpSpots(way(5, 300, { bridge: 1 }), () => true, seed).length, 0, 'bridge: none');
  assert.equal(humpSpots(way(2, 300), () => true, seed).length, 0, 'arterial: none');
}
// a bend: the hump keeps 2.5 m of straight segment on both sides
const bent = { c: 4, w: 5, pts: [[0, 0], [41, 0], [41, 60]] };
for (let seed = 0; seed < 60; seed++) for (const [x, z] of humpSpots(bent, () => true, seed)) assert.ok(Math.hypot(x - 41, z) >= 2.5 - 1e-9, 'away from the bend');
// an alley line inside a main road's carriageway gets none, one beside it keeps its humps
const main = { c: 0, w: 22, pts: [[0, 0], [100, 0]] }, alley = way(5, 100);
assert.ok(underMain([alley, main], 50, 8) && !underMain([alley, main], 50, 14) && !underMain([alley], 50, 0));
assert.ok(fs.readFileSync(new URL('../public/props-ext/sign-extras.js', import.meta.url), 'utf8').includes('shp?.dispose()'));
console.log('speed-humps: PASS');
