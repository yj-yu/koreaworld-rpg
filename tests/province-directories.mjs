import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { treeProvinces, treeRows, treeSearch } from '../public/journey/tree-directory-core.js';
import { provinces, heritageRows, findHeritage } from '../public/journey/heritage-directory-core.js';

const full = {
  경기: '경기도', 강원: '강원특별자치도', 충북: '충청북도', 충남: '충청남도',
  전북: '전북특별자치도', 전남: '전라남도', 경북: '경상북도',
  경남: '경상남도', 제주: '제주특별자치도',
};

const read = url => JSON.parse(readFileSync(url, 'utf8'));
const origin = { x: 0, z: 0 };
// Distances do not matter here. Keep the projection small enough for
// the register's prevalidated walks irrespective of latitude.
const project = (lat, lon) => [lon, lat];

function checkAddresses(rows, find, province, english) {
  const sample = rows.find(row => /^[가-힣]{1,5}[시군]$/.test(row.district));
  assert.ok(sample, province);
  const district = sample.district;
  const expected = find(district);
  assert.ok(expected.includes(sample));
  for (const prefix of [province, full[province], english]) {
    assert.deepEqual(find(prefix + ' ' + district), expected, prefix);
  }
  assert.deepEqual(find(full[province] + district), expected);
  const foreign = province === '전남' ? '경상북도' : '전라남도';
  assert.equal(find(foreign + ' ' + district).length, 0);
}

for (const [province, official] of Object.entries(full)) {
  test(official + ' protected trees keep district and species filters without romanizing', () => {
    const [, english, url] = treeProvinces.find(([key]) => key === province);
    const rows = treeRows(read(url), province, origin, project);
    const search = treeSearch(rows, () => assert.fail('unexpected translation'), province);
    checkAddresses(rows, query => search.find({ query }), province, english);
    const { district, species } = rows[0];
    const expected = rows.filter(row => row.species === species && row.district === district);
    assert.deepEqual(search.find({ query: official, district, species }), expected);
    if (province === '전남') {
      const yeosu = search.find({ query: '전라남도 여수시' });
      assert.ok(yeosu.some(row => row.locality === '소라면 봉두리' && row.species === '느티나무'));
      assert.deepEqual(yeosu, search.find({ query: '여수시' }));
    }
  });

  test(official + ' heritage keeps registry numbers and type filters within the province', () => {
    const [, english, url] = provinces.find(([key]) => key === province);
    const rows = heritageRows(read(url), province, origin, project);
    checkAddresses(rows, query => findHeritage(rows, { query, province }), province, english);
    const { id, type } = rows[0];
    const query = official + ' ' + id;
    assert.deepEqual(findHeritage(rows, { province, query, type }), [rows[0]]);
    assert.deepEqual(findHeritage(rows, { province, query: english, type }),
      rows.filter(row => row.type === type));
  });
}
