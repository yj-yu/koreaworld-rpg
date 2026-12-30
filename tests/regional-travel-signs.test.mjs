import assert from 'node:assert/strict';
import test from 'node:test';
import { collectTravelSigns, travelSigns } from '../scripts/regional-services/travel-signs.mjs';

const rural = () => '전남|신안군|흑산면';
const dry = () => [1, 2, 11, 12];
const sign = (name, category, x = 0) => ({ name, category, x, z: 6 });

function select(input, groups = new Map(), locate = rural, terrain = dry) {
  const candidates = { homestay: [], garage: [] };
  assert.deepEqual([...collectTravelSigns(input, candidates)], input);
  return [...travelSigns(candidates, groups, locate, terrain)];
}

test('require a named sign in the right SEMAS class and preserve the mapped label', () => {
  const items = [
    sign('섬 민박', 5, 3.8), sign('대능자동차공업사', 4, 110), sign('해변카센타', 4, 230),
    sign('섬민박', 0, 500), sign('바다카센터', 1), sign('자동차공업사', 4), sign('카센터', 4),
    sign('카센타', 4), sign('민박', 5), sign('시골민박집', 5), sign('시골공업사', 4),
    sign('낚시민박', 5), sign('갯마을식당민박', 5), sign('서울카센터', 4), sign('섬<민박', 5),
    sign('바다민박', 5, Infinity), sign(null, 5)
  ];
  assert.deepEqual(select(items), [
    { name: '섬 민박', x: 4, z: 6, kind: 'homestay', source: 'semas' },
    { name: '대능자동차공업사', x: 110, z: 6, kind: 'garage', source: 'semas' },
    { name: '해변카센타', x: 230, z: 6, kind: 'garage', source: 'semas' }
  ]);
});

test('ignore unstable boundaries, urban districts, water and absent cover', () => {
  const items = [sign('흑산민박', 5, 2.2), sign('흑산카센터', 4, 9.2)];
  for (const locate of [() => null, () => '서울|강남구|가상면', () => '경기|양주시|광적동',
    x => Number.isInteger(x) ? rural() : '전남|신안군|지도읍']) {
    assert.deepEqual(select(items, undefined, locate), []);
  }
  for (const code of [13, 255]) {
    assert.deepEqual(select(items, undefined, rural, () => [2, 2, code, 2]), []);
  }
  assert.equal(select(items, undefined, () => '전남|신안군|지도읍').length, 2);
});

test('existing landmarks win at 15m and nearby spelling variants collapse within 80m', () => {
  const groups = new Map([['bus', [['선착장', 0, 6, 'bus']]]]);
  const items = [
    sign('선착장민박', 5, -15), sign('달빛 민박', 5, -16), sign('달빛민박', 5, -96),
    sign('달빛민박', 5, -97), sign('섬카센터', 4, 15), sign('성진카센타', 4, 16),
    sign('성진 카센터', 4, 96), sign('성진카센터', 4, 97)
  ];
  assert.deepEqual(select(items, groups).map(row => row.x), [-16, -97, 16, 97]);
});
