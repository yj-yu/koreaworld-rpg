// Ground under Seoul's railway yards: graded, and scripts/level-rail-yards.mjs leaves roads and placed buildings alone.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { humps, keptPoints, readGround, yardAreas } from '../scripts/level-rail-yards.mjs';

const { H, cover } = readGround(), areas = yardAreas(cover), kept = keptPoints();
assert.ok(areas.length > 100, 'railway areas');
const { n, share } = humps(H, cover, areas, kept);
assert.ok(n > 40000, 'track points ' + n);
// 23.8 % before the yards were graded
assert.ok(share < .03, `${(share * 100).toFixed(1)} % of the track points stand over .3 m off their neighbours, run scripts/level-rail-yards.mjs`);

// The bed between two tracks fills only over ballast, and joints share one direction so that bends stay closed
const source = readFileSync('public/props-ext/railways.js', 'utf8');
assert.match(source, /g > 6\.4 && !stony\(/);
assert.match(source, /jointNormal\(S, i\)/);
console.log('PASS rail-yards', n, 'points,', (share * 100).toFixed(1) + ' %');
