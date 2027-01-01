// Dry asphalt stays matte, wet or painted ground keeps its gloss, and nearby
// walls still shade the pavement two metres out.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DRY, HOOK, dryAsphalt } from '../scripts/patches/dry-asphalt.mjs';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const shaders = JSON.parse(read('public/data/streamer-shaders.json'));
assert.equal(dryAsphalt(shaders), false, 'run node scripts/patches/dry-asphalt.mjs');
assert.ok(JSON.stringify(shaders.road).includes(JSON.stringify(HOOK + DRY).slice(1, -1)), 'last word on roughness');

const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), max = Math.max;
const DRYF = new Function('mix', 'clamp', 'max', 'roughnessFactor', 'stRoad', 'coat', 'wetHere', 'uSnow',
  'return ' + DRY.match(/roughnessFactor=(.*);/)[1]);
const rough = (...v) => DRYF(mix, clamp, max, ...v);
assert.ok(rough(.56, 1, 0, 0, 0) > .95, 'polished lanes are still matte when dry');
assert.equal(rough(.3, 1, 0, 1, 0), .3, 'wet');
assert.equal(rough(.74, 0, 0, 0, 0), .74, 'paint');
assert.equal(rough(.44, 1, 0, 0, 1), .44, 'slush');

const ao = read('public/app-ext/street-ao.js').match(/visibility=(1\.-1\.25[^;]*);/)[1];
const visible = new Function('occluded', 'return ' + ao);
let last = 1;
for (let o = .05; o <= 1; o += .05) { const v = visible(o); assert.ok(v < last && v > 0); last = v; }
console.log('[PASS] dry asphalt is matte, wet gloss kept, contact shade steady');
