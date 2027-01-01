// Dry asphalt does not turn pale a few metres ahead of a low eye: its glints are hidden towards the horizon, while the
// grain at the feet, wet and snowy ground, paint and the night street keep theirs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HOOK, SHEEN, asphaltSheen } from '../scripts/patches/asphalt-sheen.mjs';

const shaders = JSON.parse(fs.readFileSync(new URL('../public/data/streamer-shaders.json', import.meta.url), 'utf8'));
assert.equal(asphaltSheen(shaders), false, 'run node scripts/patches/asphalt-sheen.mjs');
const end = Object.fromEntries(shaders.road).lights_fragment_end;
assert.equal(end.split(SHEEN).length, 2, 'installed once');
assert.ok(end.indexOf(SHEEN) < end.indexOf(HOOK), 'before the rain film, which sets its own reflection');
// Arithmetic only: every phone pays for it on every road pixel.
assert.ok(!/texture|surfaceRead|for\(|pow\(/.test(SHEEN), 'no texture read, loop or pow');

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), max = Math.max;
const HIDE = new Function('clamp', 'max', 'graze', 'stRoad', 'coat', 'uWet', 'uSnow', 'uNight', 'return ' + SHEEN.match(/float hide=(.*);/)[1]);
// Share of the glint that is left at an eye elevation in degrees above the road.
const left = (deg, road = 1, coat = 0, wet = 0, snow = 0, night = 0) => 1 - HIDE(clamp, max, 1 - Math.sin(deg * Math.PI / 180), road, coat, wet, snow, night);
// Looking down at the feet (30 degrees and steeper) the sparkle of the stones stays.
assert.ok(left(30) > .9 && left(45) > .97, 'near ground keeps its grain: ' + left(30).toFixed(2));
// From eight metres on (below about 10 degrees for a walker) more than a third and less than two thirds are hidden.
for (const deg of [10, 6, 3, 1]) assert.ok(left(deg) > .3 && left(deg) < .66, deg + ' degrees leaves ' + left(deg).toFixed(2));
// Never all of it: real asphalt does brighten at the horizon.
assert.ok(left(0) >= .3);
let last = 0;
for (let deg = 0; deg <= 90; deg += 1) { const v = left(deg); assert.ok(v >= last - 1e-9, 'smooth and monotonic'); last = v; }
// Other ground and other hours are as they were.
assert.equal(left(5, 0), 1, 'paint, manhole lids and pavement');
assert.equal(left(5, 1, 1), 1, 'coated paint');
assert.equal(left(5, 1, 0, 1), 1, 'rain');
assert.equal(left(5, 1, 0, 0, 1), 1, 'snow');
assert.equal(left(5, 1, 0, 0, 0, 1), 1, 'night');
console.log('[PASS] asphalt sheen: ' + Math.round(100 * (1 - left(6))) + ' % of the glint hidden at 6 degrees, ' + Math.round(100 * (1 - left(30))) + ' % at 30, none on wet, snowy, painted or night ground');
