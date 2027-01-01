import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { regions } from '../public/journey/daily-markets/catalog.js';
import { project, matches } from '../public/journey/daily-markets/core.js';

const official = {
  경기: '경기도', 강원: '강원특별자치도', 충북: '충청북도', 충남: '충청남도',
  전북: '전북특별자치도', 전남: '전라남도', 경북: '경상북도', 경남: '경상남도',
  제주: '제주특별자치도', 세종시: '세종특별자치시',
};
const options = { position: { x: 0, z: 0 }, toXZ: (lat, lon) => [lon, lat] };
function page(province, translate = String) {
  const [, url] = regions.find(([key]) => key === province);
  return project(JSON.parse(readFileSync(url)), province, options, translate);
}

test('pasted town and market addresses resolve on every published page', () => {
  for (const [province] of regions) {
    const rows = page(province);
    const long = official[province] || province + '광역시';
    assert.deepEqual(matches(rows, { query: long }), rows);
    for (const row of rows) {
      const address = (row.town + row.name).replace(/\s/g, '');
      for (const query of [address, long + address, row.name]) {
        const results = matches(rows, { query });
        assert.ok(results.includes(row), query);
      }
    }
  }
});

test('county prefix scopes mixed initials and keeps town and product constraints', () => {
  const rows = page('충남', name => name === '금산수삼시장' ? 'Geumsan Ginseng Market' : name);
  const target = rows.find(row => row.name === '금산수삼시장');
  for (const query of ['충남금산군수삼시장', '충청남도금산군ㅅㅅㅅㅈ',
    '금산군ㅅㅅ시장', 'Chungcheongnam-do GINSENG', '충남 금산 ㄱㅅㅅㅅㅅㅈ']) {
    assert.ok(matches(rows, { query, mask: target.goods }).includes(target), query);
    assert.deepEqual(matches(rows, { query, town: '부여군' }), []);
    assert.deepEqual(matches(rows, { query, mask: 512 }), []);
  }
  for (const query of ['충청북도 금산군', '부여군금산수삼시장', '금산군금산군']) {
    assert.deepEqual(matches(rows, { query }), []);
  }
});

test('address completion retains historical five-day spelling and city labels', () => {
  const rows = page('제주');
  const target = rows.find(row => row.name === '중문오일시장');
  for (const query of ['서귀포시중문５일장', '제주도서귀포시중문오일장', 'Jeju Province 중문5일시장']) {
    assert.ok(matches(rows, { query }).includes(target), query);
  }
  assert.ok(!matches(rows, { query: '제주시' }).includes(target));
  const busan = page('부산');
  assert.deepEqual(matches(busan, { query: 'Busan Metropolitan City 강서구' }),
    matches(busan, { town: '강서구' }));
  assert.deepEqual(matches([], { query: '강원도' }), []);
  const gangwon = page('강원');
  assert.deepEqual(matches(gangwon, { query: '강릉시장' }),
    gangwon.filter(row => row.name.includes('강릉시장')));
});
