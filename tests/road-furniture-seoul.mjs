// The Seoul stop signs, height bars and parking signs draw the same vertices as before their shapes were shared with the rest of
// the country (public/props-ext/stop-signs.js, height-bars.js, parking-entrances.js; road-furniture.js draws the others).
// The hashes were taken from the renderers before that change, over the real Seoul tables and a made up street grid.
// Run: node tests/road-furniture-seoul.mjs
import assert from 'node:assert/strict';
import { drawn } from './helpers/furniture-world.mjs';
import { createStopSigns } from '../public/props-ext/stop-signs.js';
import { createHeightBars } from '../public/props-ext/height-bars.js';
import { createParkingEntrances } from '../public/props-ext/parking-entrances.js';

// [renderer, table, place in Seoul with several rows near, expected meshes]
const CASES = [
  [createStopSigns, 'stop-signs.json', [-12500, 1500], { 'stop-signs': [1141, 'd57ff91ede2f8072'] }],
  [createHeightBars, 'height-bars.json', [-1900, 4750], { 'height-bar-frames': [636, '9bb8777e564a7c70'], 'height-bar-text': [24, '4ebcacb8bd1e0caa'] }],
  [createParkingEntrances, 'parking-entrances.json', [-17500, 7400], { 'parking-entrance-plates': [336, '350c3ca817f3143e'], 'parking-entrance-text': [224, '7cfe0ec493da8104'] }],
];
for (const [create, table, at, want] of CASES) {
  const got = await drawn(create, table, at);
  if (process.argv.includes('--print')) { console.log(table, JSON.stringify(got)); continue; }
  assert.deepEqual(got, want, table);
  console.log(`[PASS] ${table}: ${Object.keys(got).length} mesh(es) as before`);
}
