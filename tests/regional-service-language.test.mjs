import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { serviceAreas, areaPrefix } from '../public/app-ext/regional/district/query.js';
import { romanizeKo } from '../src/road-name-roman.js';

const index = JSON.parse(readFileSync(new URL('../public/app-ext/regional-index.json', import.meta.url)));
const find = text => serviceAreas(index, text, romanizeKo);

test('English service-first searches preserve district choices and city wards', () => {
  for (const [english, korean] of [
    ['Pharmacies in Goseong', '고성 약국'],
    ['public toilets in Gangneung', '강릉 공중화장실'],
    ['bus stops in Suwon-si', '수원시 버스 정류장'],
    ['libraries in Gwangju', '광주 도서관'],
    ['Jeju-do traditional markets', '제주도 전통시장'],
    ['bookshops in 울릉군', '울릉군 서점'],
    ['farm machinery rentals in Jeonnam', '전남 농기계 임대소'],
    ['petrol stations in Busan', '부산 주유소'],
    ['notice boards in Gyeongnam', '경남 읍면 안내판']
  ]) {
    assert.ok(find(korean), korean);
    assert.deepEqual(find(english), find(korean), english);
  }
  for (const text of ['library in', 'in Suwon', 'market in Atlantis', 'museum in Seoul', '미등록 in 대전']) {
    assert.equal(find(text), undefined, text);
  }
});

test('fresh catalogs can reuse spellings without reusing any selected district IDs', () => {
  let calls = 0;
  const spell = name => { calls++; return romanizeKo(name); };
  const initial = serviceAreas(index, 'Suwon library', spell);
  assert.equal(initial[0].ids.size, 4);
  const first = calls;
  assert.ok(first > 0);
  initial[0].ids.clear();
  const clone = { ...index, areas: index.areas.slice() };
  assert.equal(serviceAreas(clone, 'libraries in Suwon', spell)[0].ids.size, 4);
  assert.equal(areaPrefix(clone, 'Suwon / central', spell).ids.size, 4);
  assert.equal(calls, first);
  clone.areas.reverse();
  // Preserve the reserved empty entry and check a shifted position.
  clone.areas.unshift(clone.areas.pop());
  const result = serviceAreas(clone, 'Gangneung pharmacy', spell);
  assert.deepEqual([...result[0].ids], [clone.areas.indexOf('강원 강릉시')]);
  assert.ok(calls > first);
  assert.equal(serviceAreas(clone, 'Gangneung pharmacy', () => 'unknown'), undefined);
});

test('all districts remain addressable after switching language and province ordering', () => {
  const other = { ...index, districts: index.districts.slice().reverse() };
  for (const [id, area] of index.areas.entries()) {
    if (!area) continue;
    const latin = area.split(' ').map(romanizeKo).join(' ');
    const choices = serviceAreas(other, 'libraries in ' + latin, romanizeKo);
    assert.ok(choices?.some(option => option.ids.has(id) &&
      other.districts[option.province][0] === area.split(' ')[0]), area);
    assert.deepEqual([...find(area + ' 약국')[0].ids], [id], area);
  }
});
