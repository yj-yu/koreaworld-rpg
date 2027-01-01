// Speed limit signs (public/props-ext/speed-signs.js)
//  1. a two-way map road of 60 m or more gets one candidate list per direction, 22, 32, 42 m in (first half only), travel direction
//     pointing along the way it is driven; a one-way road only forward; short roads none
//  2. the speed-limits.json file still matches the map roads (otherwise the module draws nothing), and every value has an atlas cell
// Run: node tests/speed-signs.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeSpeed } from '../public/traffic-ext/speed-survey/codec.js';
globalThis.location = { search: '' };
const { signSpots, roadSig, VALUES } = await import('../public/props-ext/speed-signs.js');

const row = [1, 12, 0, 0, 200, 0];
const [fw, bw] = signSpots(row, false);
assert.deepEqual(fw.map(p => p[0]), [22, 32, 42]); assert.ok(fw.every(p => p[2] === 1 && p[3] === 0));
assert.deepEqual(bw.map(p => p[0]), [178, 168, 158]); assert.ok(bw.every(p => p[2] === -1));
assert.equal(signSpots(row, true).length, 1, 'one-way: forward only');
assert.equal(signSpots([1, 12, 0, 0, 50, 0], false).length, 0, 'short road');
const s = signSpots([1, 12, 0, 0, 70, 0], false);
assert.deepEqual(s[0].map(p => p[0]), [22, 32], 'only spots in the first half');
const man = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url))), j = JSON.parse(readFileSync(new URL('../public/data/speed-limits.json', import.meta.url)));
assert.equal(roadSig(man.mapRoads.slice(0, j.n)), j.sig, 'speed-limits.json matches the map roads');
const used = new Set([...j.v].map(c => parseInt(c, 36) * 10).filter(v => v >= 30));
for (const v of used) assert.ok(VALUES.includes(v), 'atlas cell for ' + v);
console.log('speed-signs: PASS', { limits: [...used].sort((a, b) => a - b) });

const dir = 'public/data/regional-speed/';
const { tiles } = JSON.parse(readFileSync(dir + 'index.json'));
const limits = new Set();
for (const id of tiles) {
  const { data, n } = decodeSpeed(readFileSync(dir + id + '.bin'));
  for (let i = 2; i < 3 * n; i += 3) limits.add((data[i] & 15) * 10);
}
assert.ok(limits.has(20), 'regional 20 km/h sample');
for (const v of limits) assert.ok(VALUES.includes(v), 'regional sign face for ' + v);
