import assert from 'node:assert/strict';
import test from 'node:test';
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
