import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { areaPrefix, serviceAreas } from '../public/app-ext/regional/district/query.js';
import { labels } from '../public/app-ext/regional/place.js';
import { romanizeKo } from '../src/road-name-roman.js';

const read = file => JSON.parse(readFileSync(new URL('../public/' + file + '.json', import.meta.url)));
const index = read('app-ext/regional-index');
// Full spellings of the source districts compiled by import-areas.mjs.
const full = {
  부산: '부산광역시', 대구: '대구광역시', 인천: '인천광역시',
  전남광주: '전남광주통합특별시', 대전: '대전광역시', 울산: '울산광역시',
  세종시: '세종특별자치시', 경기: '경기도', 강원: '강원특별자치도',
  충북: '충청북도', 충남: '충청남도', 전북: '전북특별자치도',
  경북: '경상북도', 경남: '경상남도', 제주: '제주특별자치도'
};
const shorten = word => word.length > 2 && /[시군구]$/.test(word) ? word.slice(0, -1) : word;

test('full source names and unambiguous local abbreviations reach the same directory entries', t => {
  let areas = 0, abbreviated = 0, pairs = 0;
  for (const [province, [region, , hash]] of index.districts.entries()) {
    for (const [id, , categories] of read('korea/regional-pages/' + hash)) {
      const [, ...units] = index.areas[id].split(' ');
      const source = [full[region], ...units];
      const short = [full[region], ...units.map(shorten)];
      const forms = [source.join(' '), short.join(' '), short.join('')];
      if (/^(경남|경북|충남|충북|전북)$/.test(region) || region === '전남광주' && !units[0].endsWith('구')) {
        forms.push([region.slice(0, 2) + '도', ...units.map(shorten)].join(' '));
        abbreviated++;
      }
      for (const form of forms) {
        assert.deepEqual(areaPrefix(index, form + ' / 중앙').ids, new Set([id]), form);
        const choices = serviceAreas(index, form + ' 정류장');
        assert.equal(choices?.length, 1, form);
        assert.deepEqual([...choices[0].ids], [id], form);
        assert.equal(choices[0].province, province);
      }
      for (const [kind] of categories) {
        const query = forms[0] + ' ' + labels[kind].split(' (')[0];
        const choices = serviceAreas(index, query);
        assert.equal(choices?.length, 1, query);
        assert.equal(choices[0].kind, kind);
        assert.deepEqual([...choices[0].ids], [id], query);
        pairs++;
      }
      areas++;
    }
  }
  assert.equal(areas, index.areas.length - 1);
  assert.ok(abbreviated > 100);
  t.diagnostic(JSON.stringify({ areas, abbreviated, pairs }));
});

test('combined province queries preserve historic subdivisions and homonyms', () => {
  const choices = q => serviceAreas(index, q + ' 학교', romanizeKo);
  const names = q => choices(q).map(o => o.name).sort();
  const combined = choices(full.전남광주);
  assert.deepEqual(combined, choices('전남광주'));
  assert.deepEqual(combined, choices(romanizeKo(full.전남광주)));
  const [whole] = combined;
  assert.ok(whole.wide);
  assert.deepEqual(whole.ids, new Set([...choices('전남도')[0].ids, ...choices('광주광역시')[0].ids]));
  assert.deepEqual(names('광주'), ['경기 광주시', '광주광역시']);
  assert.deepEqual(names('고성'), ['강원 고성군', '경남 고성군']);
  assert.deepEqual(names('경남도 고성'), ['경남 고성군']);
  for (const bad of ['전남도 동구', '광주광역시 신안군', '경북도 고성', '경기동', '경남도청', '전남광주통합특별시 북']) {
    assert.equal(choices(bad), undefined, bad);
  }
});
