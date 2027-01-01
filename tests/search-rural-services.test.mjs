import assert from 'node:assert/strict';
import test from 'node:test';
import { categoryMatch, createNear, queryCategory } from '../public/app-ext/search-near.js';

// Names and trade codes sampled from mapped SEMAS signs, including 흑산면
// (하나민박), 소성면 (세운농기계수리센터) and 법원읍 (금오전기철물).
// Coordinates in the radius tests are synthetic, not advertised locations.
const services = [
  ['주유소', 'gas station', 1, ['해동주유소', '법원주유소'], '해동주유소식당'],
  ['민박', 'guesthouse', 5, ['하나민박', '섬누리민박'], '금성횟집민박'],
  ['방앗간', 'rice mill', 0, ['단촌떡방앗간', '종로떡방앗간'], '참새방앗간'],
  ['철물점', 'hardware store', 1, ['금오전기철물', '경남철물건재', '마을철물점'], '철물점옆카페'],
  ['카센터', 'auto repair', 4, ['대능현대자동차공업사', '명인카센타', '주내카센터'], '카센터빌딩'],
  ['세탁소', 'laundry', 4, ['부부세탁소', '동네빨래방'], '세탁소옆집'],
  ['농자재', 'farm supplies', 1, ['파주종묘농약사', '희망농자재', '우리농약종묘사'], '농자재운송'],
  ['농기계', 'farm machinery', 4, ['세운농기계수리센터', '신영농기계'], '농기계박물관'],
  ['동물병원', 'vet', 2, ['법원동물병원', '통일산업동물병원'], '법원병원']
];

const shop = (name, trade) => Object.assign([name, '', 'b', 0, 0], { k: trade });

for (const [ko, en, trade, names, unrelated] of services) {
  test(ko + ' matches the same mapped signs in Korean and English', () => {
    const cat = queryCategory(ko);
    assert.ok(cat);
    for (const alias of [en, '근처 ' + ko, ko + ' 주변', en.toUpperCase() + ' near me']) {
      assert.equal(queryCategory(alias)?.id, cat.id, alias);
    }
    for (const name of names) {
      for (const code of [0, 1, 2, 3, 4, 5]) {
        const expected = code === trade || (ko === '농기계' && code === 1);
        assert.equal(categoryMatch(cat, shop(name, code)), expected, name + ' trade ' + code);
      }
    }
    assert.equal(categoryMatch(cat, shop(unrelated, trade)), false);
    assert.equal(categoryMatch(cat, [names[0], '', 's', 0, 0]), false, 'station names are not shops');
  });
}

test('attached proximity markers work without turning named shops into category queries', () => {
  assert.equal(queryCategory('근처카센터')?.id, queryCategory('카센터').id);
  assert.equal(queryCategory('세탁소근처')?.id, queryCategory('세탁소').id);
  for (const name of ['부부세탁소', '주내카센터', '하나민박']) assert.equal(queryCategory(name), null);
});

test('a wrong local trade cannot hide a village sign beyond the first nine cells', async () => {
  for (const [ko, en, trade, [name]] of services) {
    const calls = [];
    const near = createNear({
      manifest: { origin: {} }, pos: { x: 0, z: 0 }, fetchJson: () => [],
      streamer: { korea: { searchShops(i, j) {
        calls.push([i, j]);
        if (j) return [];
        if (i === 0) return [[50, 0, 0, 3, name]];
        if (i === 2) return [[1100, 0, 0, trade, name], [1200, 0, 0, 3, name]];
        if (i === 3 && ko === '농기계') return [[1700, 0, 0, 1, '경기농기계']];
        if (i === 6) return [[3001, 0, 0, trade, name]];
        return [];
      } } }
    });
    const rows = await near.ensure(ko);
    const hits = rows.filter(row => categoryMatch(queryCategory(en), row));
    const expected = [[name, trade, 1100]];
    if (ko === '농기계') expected.push(['경기농기계', 1, 1700]);
    assert.deepEqual(hits.map(row => [row[0], row.k, row[3]]), expected, ko);
    const before = calls.length;
    await near.ensure(en);
    assert.equal(calls.length, before, 'equivalent English alias reuses the same search');
  }
});


test('local spellings and related shop terms select the same category', () => {
  for (const [query, ...aliases] of [
    ['카센터', '카센타', '자동차 정비소', '자동차공업사'],
    ['철물점', '철물건재', '철물상회'],
    ['방앗간', '떡방앗간', '기름방앗간'],
    ['농자재', '농약사', '농약종묘사'],
    ['농기계', '농기계수리센터', '농기계정비소'],
    ['세탁소', '빨래방', 'laundromat']
  ]) {
    for (const alias of aliases) assert.equal(queryCategory(alias)?.id, queryCategory(query).id, alias);
  }
});

test('cooperative shops and stores named after a market get no facility boost', () => {
  for (const [term, accepted, rejected] of [
    ['bank', ['광탄농협', '농협은행 강진지점', '농협하나로마트 ATM'],
      ['광탄농협주유소', '농협 하나로마트', '농협농기계수리센터', '농협농산물공판장']],
    ['traditional market', ['황룡시장', '강진읍전통시장'],
      ['황룡시장마트', '시장약국', '중앙시장식당', '편의점 강진시장점']],
  ]) {
    const category = queryCategory(term);
    for (const name of accepted) assert.ok(categoryMatch(category, [name, '', 'b']), name);
    for (const name of rejected) assert.ok(!categoryMatch(category, [name, '', 'b']), name);
  }
});
