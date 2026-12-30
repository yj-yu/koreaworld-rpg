import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { serviceAreas, areaPrefix } from '../public/app-ext/regional/district/query.js';
import { labels } from '../public/app-ext/regional/place.js';
import { romanizeKo } from '../src/road-name-roman.js';

const index = JSON.parse(readFileSync(new URL('../public/app-ext/regional-index.json', import.meta.url)));
const find = text => serviceAreas(index, text, romanizeKo);

test('phone initials resolve the final administrative unit, leaving collisions selectable', () => {
  for (const [short, full] of [
    ['강원 ㄱㅅ', '강원 고성군'], ['경상남도 ㄱㅅㄱ', '경남 고성군'],
    ['전남ㄱㅅ', '전라남도 곡성군'], ['광주광역시 ㄱㅅ', '광주 광산구'],
    ['경기 ᄉᄋ', '경기 수원시'], ['수원시 ㅇㅌ', '수원 영통구'],
    ['경기도 수원 ㅇㅌㄱ', '경기 수원시 영통구']
  ]) {
    const plain = find(full + ' 약국').map(choice => ({ wide: false, ...choice }));
    assert.equal(plain.length, 1, full);
    assert.deepEqual(find(short + ' 약국'), plain, short);
    assert.deepEqual(find('pharmacies in ' + short), plain, short);
  }
  const homonyms = find('ㄱㅅ 도서관');
  for (const name of ['경남 고성군', '강원 고성군', '전남광주 곡성군']) {
    assert.ok(homonyms.some(choice => choice.name === name && choice.ids.size === 1), name);
  }
  for (const text of ['강원 ㄱ 약국', '강원 ㄳㅅ 약국', '제주 ㄱㅅㄱ 약국', 'ㄱㅅ약국', '강원 ㄱㅅ 중앙약국']) {
    assert.equal(find(text), undefined, text);
  }
});

test('a particle after district initials keeps the same choices and scope', () => {
  for (const [phrase, plain] of [
    ['강원 ㄱㅅ에 있는 약국', '강원 ㄱㅅ 약국'],
    ['경남 ㄱㅅㄱ에서약국찾기', '경남 ㄱㅅㄱ 약국'],
    ['수원시 ㅇㅌ의 도서관', '수원시 ㅇㅌ 도서관'],
    ['ㄱㅅ에있는버스정류장', 'ㄱㅅ 버스 정류장'],
    ['경기도 수원 ᄋᄐᄀ에서 공중 화장실', '경기 수원 영통구 공중화장실']
  ]) {
    assert.ok(find(plain), plain);
    assert.deepEqual(find(phrase), find(plain), phrase);
  }
  for (const invalid of ['강원 ㄱ에 있는 약국', '강원 ㄱㅅ약국', 'ㄱㅅ의중앙약국', 'ㄱㅅ의apt', '강원 ㄱㅅ에서약국거리']) {
    assert.equal(find(invalid), undefined, invalid);
  }
});

test('every catalog district can be selected by final unit initials without romanization', () => {
  const order = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const noLatin = () => assert.fail('Korean search must not romanize');
  for (const [id, area] of index.areas.entries()) {
    if (!id) continue;
    const units = area.split(' ');
    const initials = Array.from(units.pop(), c => order[Math.floor((c.charCodeAt(0) - 44032) / 588)]).join('');
    const query = [...units, initials, '도서관'].join(' ');
    const choices = serviceAreas(index, query, noLatin);
    assert.ok(choices?.some(c => c.kind === 'library' && c.ids.has(id) && !c.wide), query);
  }
});

test('Korean particles allow joined words without taking ordinary shop names', () => {
  for (const [phrase, plain] of [
    ['고성에 있는 버스 정류장', '고성 버스 정류장'],
    ['강원도고성군에서약국찾기', '강원도 고성군 약국'],
    ['광주의 도서관', '광주 도서관'],
    ['의정부시의서점', '의정부시 서점'],
    ['수원시에 있는 공중 화장실', '수원시 공중화장실'],
    ['전남에서 농기계 임대소 찾기', '전남 농기계 임대소']
  ]) {
    assert.ok(find(plain), plain);
    assert.deepEqual(find(phrase.normalize('NFD')), find(plain), phrase);
  }
  for (const name of ['고성약국', '강릉에 있는 약국거리', '서울의도서관', '강릉/의약국', '의정부서점', '강릉에서']) {
    assert.equal(find(name), undefined, name);
  }
});

test('a joined province, city and ward still select only the requested district', () => {
  for (const [id, area] of index.areas.entries()) {
    if (!id) continue;
    const choices = find(area.replaceAll(' ', '') + '에있는도서관');
    assert.equal(choices?.length, 1, area);
    assert.deepEqual([...choices[0].ids], [id], area);
    assert.equal(choices[0].kind, 'library');
  }
});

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

test('every English menu title works as a prefix or suffix for an island district', () => {
  const english = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
  for (const [kind, label] of Object.entries(labels)) {
    const title = english[label];
    const expected = find('신안군 ' + label.split(' (')[0]);
    assert.equal(expected?.[0].kind, kind, label);
    assert.deepEqual(find(title + ' in Sinan'), expected, title);
    assert.deepEqual(find('Sinan ' + title), expected, title);
  }
  for (const [alias, kind] of [['guesthouses', 'homestay'], ['auto repair shops', 'garage'],
    ['grocery stores', 'grocer'], ['sports facilities', 'sport']]) {
    assert.equal(find(alias + ' in Sinan')?.[0].kind, kind);
  }
  assert.equal(find('public toilets (2025 records) in Sinan'), undefined);
});

test('the displayed English district labels round-trip into service and scoped name searches', () => {
  const english = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
  let checked = 0;
  for (const [id, area] of index.areas.entries()) {
    const label = english[area];
    if (!label?.includes(',')) continue;
    for (const text of ['libraries in ' + label, label + ' library']) {
      const choices = find(text);
      assert.equal(choices?.length, 1, text);
      assert.deepEqual([...choices[0].ids], [id], text);
      assert.equal(choices[0].kind, 'library');
    }
    for (const separator of [' / ', ' ']) {
      const scoped = areaPrefix(index, label + separator + 'central', romanizeKo);
      assert.deepEqual([...scoped.ids], [id], label);
      assert.equal(scoped.query, 'central');
    }
    checked++;
  }
  assert.ok(checked >= 150);
});

test('English units distinguish homonyms and do not broaden malformed or conflicting areas', () => {
  for (const [text, area] of [
    ['Ulleung County', '울릉군'],
    ['Goseong County,Gangwon', '강원 고성군'],
    ['Goseong County, Gyeongnam', '경남 고성군'],
    ['Jeju City, Jeju', '제주 제주시'],
    ['Haeundae District, Busan', '부산 해운대구'],
    ['Yeongtong District, Suwon City, Gyeonggi', '경기 수원시 영통구']
  ]) {
    const result = find(text + ' pharmacy');
    assert.ok(result, text);
    assert.deepEqual(result.map(c => [...c.ids]), find(area + ' 약국').map(c => [...c.ids]), text);
  }
  for (const text of ['Ulleung City', 'Suwon County', 'Goseong, Jeju', ', Gangwon', 'Goseong,', 'Goseong,,Gangwon']) {
    assert.equal(find(text + ' pharmacy'), undefined, text);
    assert.equal(areaPrefix(index, text + '/central', romanizeKo), undefined, text);
  }
});
