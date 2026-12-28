// Pine belts behind the beaches (public/app-ext/coast-pines.js): only the land side of a listed shore, no tree lost, no work elsewhere.
import assert from 'node:assert/strict';
import { BELTS, coastPines, inBelt } from '../public/app-ext/coast-pines.js';
const at = (lon, lat) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
for (const [name, lon, lat, want] of [
  ['belt of Gyeongpo', 128.9070, 37.8055, true], ['its sea', 128.9110, 37.8060, false], ['west of the lake', 128.8990, 37.8000, false],
  ['wood of Naksan', 128.6352, 38.1145, true], ['sea off Naksan', 128.6390, 38.1160, false], ['hill temple', 128.6270, 38.1250, false],
  ['wood of Maengbang', 129.2320, 37.3893, true], ['fields behind', 129.2330, 37.3860, false], ['park of Dadaepo', 128.9662, 35.0465, true], ['beach of Dadaepo', 128.9640, 35.0445, false], ['Seoul', 126.98, 37.56, false]]) assert.equal(inBelt(...at(lon, lat)), want, name);
const tree = (x, z, h) => [h, 0, 0, 0, 0, h, 0, 0, 0, 0, h, 0, x, 3, z, 1], [bx, bz] = at(128.6352, 38.1145), [ox, oz] = [bx - 480, bz];
const built = { tx: Math.floor(bx / 500), tz: Math.floor(bz / 500), trees0Mats: new Float32Array(tree(ox, oz, 9)), trees1Mats: new Float32Array([...tree(ox, oz + 5, 10), ...tree(bx, bz, 12), ...tree(ox, oz + 9, 11), ...tree(bx + 4, bz, 13)]) };
assert.equal(coastPines(built), 2);
assert.equal(built.trees0Mats.length, 48); assert.equal(built.trees1Mats.length, 32);
assert.equal(built.trees1Mats[5], 10); assert.equal(built.trees1Mats[21], 11);
assert.ok(Math.abs(built.trees0Mats[21] - 12 * .82) < 1e-4 && Math.abs(built.trees0Mats[28] - bx) < .1);
assert.equal(coastPines({ tx: 0, tz: 0, trees1Mats: new Float32Array(tree(10, 10, 9)) }), 0);
assert.equal(coastPines({ tx: built.tx, tz: built.tz, trees1Mats: null }), 0);
assert.ok(BELTS.every(b => b.deep > 60 && b.deep < 500));
console.log('coast-pines ok');
