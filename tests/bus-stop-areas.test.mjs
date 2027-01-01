import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createBusTiles } from '../public/traffic-ext/bus-net.js';
import { tagStopAreas } from '../scripts/bus/stop-areas.mjs';

const row = (x, name = '서면') => [x, -431, 0, 1000, name];

test('the stop-area dictionary follows first occurrence and leaves unconfirmed rows untouched', () => {
  const s = [row(11), row(12), row(13), row(14), row(15), row(16, '')];
  const tile = { s, r: [['route']] }, original = structuredClone(tile);
  const lookup = (x, z) => {
    assert.equal(z, -43.1);
    return new Map([[1.1, '강원|홍천군|서면'], [1.2, '강원|양양군|서면'],
      [1.3, '강원|홍천군|동면'], [1.4, '서울|종로구|청운동'], [1.6, '강원|양양군|서면']]).get(x);
  };
  tagStopAreas('gangwon', tile, lookup);
  assert.deepEqual(tile.a, ['강원|홍천군', '강원|양양군']);
  assert.deepEqual(s.map(r => r.slice(5)), [[0], [1], [0], [], [], []]);
  const first = JSON.stringify(tile);
  tagStopAreas('gangwon', tile, lookup);
  assert.equal(JSON.stringify(tile), first);
  tagStopAreas('gangwon', tile, () => null);
  assert.deepEqual(tile, original);
});

test('the published SGIS snapshot places the Yanggu platform in its own county', () => {
  const tile = { s: [[946496, -721057, 0, 1000, '곰취시내버스정류장']], r: [] };
  tagStopAreas('gangwon', tile);
  assert.deepEqual(tile.a, ['강원|양구군']);
  assert.equal(tile.s[0][5], 0);
});

test('unrelated bus formats bypass the join and unknown row extensions fail closed', () => {
  for (const kind of ['seoul', 'coach']) {
    const tile = { s: [[0, 0]], r: [] };
    assert.equal(tagStopAreas(kind, tile, () => assert.fail()), tile);
  }
  assert.throws(() => tagStopAreas('jeju', { s: [[...row(10), 'unexpected']] }, () => null),
    /Unknown municipal stop extension/);
});

const published = (region, key) =>
  JSON.parse(readFileSync(new URL('../public/bus/' + region + '/t_' + key + '.json', import.meta.url)));

test('a snapped shore stop retains the exact county for a fare lookup, even before government data loads', async () => {
  for (const [region, key, name, expected, count] of [
    ['gyeongbuk', '26_7', '골장', '경북|울진군', 1],
    ['gyeongbuk', '42_0', '천부정류장', '경북|울릉군', 2],
    ['jeolla', '-2_43', '옹암', '전남|장흥군', 2],
    ['jeolla', '1_42', '신금', '전남|고흥군', 2]
  ]) {
    const tile = published(region, key);
    const rows = tile.s.filter(s => s[4] === name);
    assert.equal(rows.length, count);
    const before = structuredClone(tile);
    for (const stop of rows) stop.length = 5;
    assert.deepEqual(tagStopAreas(region, tile), before);
    let reads = 0;
    const service = createBusTiles(async path => {
      reads++;
      return path.endsWith('index.json') ? [key] : tile;
    }, () => {});
    try {
      service.load([region], rows[0][0] / 10, rows[0][1] / 10, 0);
      await new Promise(resolve => setImmediate(resolve));
      for (const [x, z] of rows) {
        assert.equal(service.fareAreaAt({ x: x / 10, z: z / 10, name }), expected);
      }
      assert.equal(reads, 2);
    } finally { service.dispose(); }
  }
});

test('unknown, displaced or contradictory platforms never inherit a coastal fare area', () => {
  const original = published('gyeongbuk', '26_7');
  const i = original.s.findIndex(s => s[4] === '골장');
  const lookup = (x, z) => x === original.s[i][0] / 10 && z === original.s[i][1] / 10 ? null : '경북|울진군|죽변면';
  for (const change of [
    tile => { tile.s[i][4] += '입구'; },
    tile => { tile.r.push(['elsewhere:9', null, null, null, null, null, null, null, null, null, [[0, 0, i]]]); },
    tile => { tile.r = []; }
  ]) {
    const tile = structuredClone(original);
    change(tile);
    assert.equal(tagStopAreas('gyeongbuk', tile, lookup).s[i].length, 5);
  }
  const shifted = structuredClone(original);
  shifted.s[i][0] += 1000;
  const at = x => x === shifted.s[i][0] / 10 ? null : '경북|울진군|죽변면';
  assert.equal(tagStopAreas('gyeongbuk', shifted, at).s[i].length, 5);
  const conflict = structuredClone(original);
  assert.equal(tagStopAreas('gyeongbuk', conflict, () => '강원|삼척시|원덕읍').a[0], '강원|삼척시');
});
