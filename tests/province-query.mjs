import assert from 'node:assert/strict';
import { test } from 'node:test';
import { localQuery } from '../public/journey/province-query.js';

const examples = [
  ['경기', '경기도', 'Gyeonggi', '양평군'],
  ['강원', '강원특별자치도', 'Gangwon', '평창군'],
  ['충북', '충청북도', 'Chungbuk', '괴산군'],
  ['충남', '충청남도', 'Chungnam', '부여군'],
  ['전북', '전북특별자치도', 'Jeonbuk', '임실군'],
  ['전남', '전라남도', 'Jeonnam', '여수시'],
  ['경북', '경상북도', 'Gyeongbuk', '청송군'],
  ['경남', '경상남도', 'Gyeongnam', '하동군'],
  ['제주', '제주특별자치도', 'Jeju', '서귀포시'],
];

test('the selected register accepts its displayed and official labels', () => {
  for (const [key, full, english, district] of examples) {
    for (const label of [key, full, english, english.toUpperCase(), english + ' Province']) {
      assert.equal(localQuery(label, key), '');
      assert.equal(localQuery(label + ' ' + district, key), district);
      assert.equal(localQuery(district + ' ' + label, key), district);
    }
    assert.equal(localQuery(full + district + ' 소나무', key), district + ' 소나무');
    assert.equal(localQuery(full.normalize('NFD') + district, key), district);
  }
});

test('historical labels, pasted addresses and mixed-language search preserve downstream terms', () => {
  assert.equal(localQuery('강원도평창군', '강원'), '평창군');
  assert.equal(localQuery('전라북도 임실군', '전북'), '임실군');
  assert.equal(localQuery('제주도제주시', '제주'), '제주시');
  assert.equal(localQuery('Jeollanam-do Yeosu-si', '전남'), 'Yeosu-si');
  assert.equal(localQuery('  전라남도\t여수시 소라면 봉두리  ', '전남'), '여수시 소라면 봉두리');
  assert.equal(localQuery('여수시 전남 ㄴㅌㄴㅁ', '전남'), '여수시 ㄴㅌㄴㅁ');
  assert.equal(localQuery('경상남도 하동군12345', '경남'), '하동군12345');
});

test('never remove another province, city suffix, or fragment of a place name', () => {
  for (const [key, full, english, district] of examples) {
    for (const [other] of examples) {
      if (key === other) continue;
      for (const label of [key, full, english]) {
        assert.equal(localQuery(label + ' ' + district, other), label + ' ' + district);
      }
    }
  }
  for (const value of ['제주시', '제주시 한림읍', '제주도서관', 'Jeju-si', 'JejuCity']) {
    assert.equal(localQuery(value, '제주'), value);
  }
  assert.equal(localQuery('전남대학교', '전남'), '전남대학교');
  assert.equal(localQuery('강원도립공원', '강원'), '강원도립공원');
  assert.equal(localQuery('전남 여수시', 'toString'), '전남 여수시');
  assert.equal(localQuery('', '경기'), '');
});
