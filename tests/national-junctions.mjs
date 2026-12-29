// Inspect the release independently of the bootstrap command. Removing
// every national label must leave the original 16 km tile set intact.
import assert from 'node:assert/strict';
import { isolated, nearby, project } from '../scripts/lib/junction-names/catalog.mjs';
import { english, line, metadata, read, release, sameDisplay, shipped, strip } from '../scripts/lib/junction-names/national.mjs';
import { mergeNodes } from '../scripts/lib/junction-names/parse.mjs';
import { encodeTile } from '../public/traffic-ext/junction-names/codec.js';
import { createJunctionNames } from '../public/traffic-ext/junction-names/index.js';
import { nearDMZ } from '../src/dmz-range.js';
import { inSeoul } from '../public/props-ext/road-furniture-core.js';

const at = nearby([{ x: -150, z: -1, ko: '역전사거리' }]);
assert.equal(isolated({ x: -40, z: -1, ko: '다른삼거리' }, at), false);
assert.equal(isolated({ x: -1, z: -1, ko: '역전 사거리' }, at), false);
assert.equal(isolated({ x: 1, z: -1, ko: '역전사거리' }, at), true);
assert.throws(() => project(['1234567890', '주소지 1번', 127, 37]));
assert.throws(() => project(['1234567890', '역전삼거리', 37, 127]));
assert.throws(() => project(['042', '역전삼거리', 127, 37]));

const { index, tiles } = shipped(), rows = read(release);
assert.deepEqual(index.national, metadata(rows));
const before = new Map([...tiles].map(([id, list]) => [id, list.slice()]));
strip(tiles, rows);
const old = nearby([...tiles.values()].flat()), additions = nearby(rows);
const conflict = sameDisplay([...tiles.values()].flat(), rows);
const overlap = [{ x: 0, z: 0, ko: '진변 사거리' }, { x: 313, z: 513, ko: '진변사거리' }];
assert.ok(overlap.every(sameDisplay([], overlap)));
assert.ok(!rows.some(r => r.ko === '진변사거리' && r.x === -8071 && r.z === 141483));
assert.ok(tiles.get('-1_8').some(r => r.ko === '진변사거리' && r.x === -7758 && r.z === 141996));
const ids = new Set();
let bytes = 0, peak = 0;
for (const [id, list] of tiles) {
  assert.ok(list.length, 'Empty tile without the supplement');
  const delta = before.get(id).length - list.length;
  assert.ok(delta >= 0 && delta <= 32);
  const size = values => Buffer.byteLength(line(encodeTile(id, values)));
  const extra = size(before.get(id)) - size(list);
  assert.ok(extra >= 0 && extra <= 1792, id);
  peak = Math.max(peak, extra);
  bytes += extra;
}
assert.ok(bytes > 0 && bytes <= 192000);
for (const r of rows) {
  assert.ok(!conflict(r));
  assert.ok(isolated(r, old) && isolated(r, additions));
  assert.ok(!inSeoul(r.x, r.z) && !nearDMZ(r.x, r.z));
  assert.ok(typeof r.survey === 'boolean');
  const points = r.points.map(([id, lon, lat]) => {
    assert.ok(!ids.has(id));
    ids.add(id);
    const p = project([id, r.ko, lon, lat]);
    assert.ok(Math.hypot(p.x - r.x, p.z - r.z) <= 65);
    return p;
  });
  const merged = mergeNodes(points);
  assert.equal(merged.length, 1);
  assert.equal(Math.round(merged[0].x), r.x);
  assert.equal(Math.round(merged[0].z), r.z);
  assert.ok(Math.hypot(r.x - r.lamp[0], r.z - r.lamp[1]) <= 33);
  assert.ok(english(r.ko));
}

// The runtime loader must see exactly the reviewed name and pronunciation
// from each local lamp, including a light in a neighbouring tile.
const served = new Map();
served.set('index.json', index);
for (const [id, list] of before) served.set(id + '.json', encodeTile(id, list));
const loader = createJunctionNames(async file => {
  const data = served.get(file);
  assert.ok(data, 'Unlisted tile ' + file);
  return data;
}, () => {});
for (const r of rows) {
  loader.at(...r.lamp);
  await new Promise(resolve => setImmediate(resolve));
  const found = loader.at(...r.lamp);
  assert.deepEqual(found, [r.ko, english(r.ko), r.x, r.z]);
  assert.ok(loader.size <= 4);
}
console.log('[PASS] national junctions', { count: rows.length, sources: ids.size, bytes, peak });
