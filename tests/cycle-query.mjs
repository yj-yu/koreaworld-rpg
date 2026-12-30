import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { prepare } from '../public/journey/cycle-atlas/catalog.js';
import { matcher } from '../public/journey/cycle-atlas/query.js';

const data = JSON.parse(readFileSync('public/data/cycle-atlas/sites.json'));
const atlas = prepare(data, String);
const english = prepare(data, label => label === '송악산' ? 'Songaksan' : 'Translated');
const matches = (query, source = atlas) => source.points.filter(matcher(query, source));

test('blank input lets ranking skip search entirely', () => {
  for (const term of ['', '   ', ' ( - ) ']) assert.equal(matcher(term, atlas), null);
});

test('long province forms identify the same places in both languages', () => {
  for (const [term, prefix] of [
    ['강원특별자치도강릉', '강원 강릉시'], ['경상남도', '경남 '],
    ['경상북도', '경북 '], ['충청남도', '충남 '], ['충청북도청주', '충북 청주시'],
    ['전라북도', '전북 '], ['전북특별자치도', '전북 '], ['세종특별자치시', '세종시'],
    ['대구광역시', '대구 '], ['인천광역시', '인천 '], ['경기도', '경기 '],
    ['대전광역시', '대전 '], ['부산광역시', '부산 '], ['제주특별자치도', '제주 '],
  ]) {
    for (const source of [atlas, english]) {
      const expected = source.points.filter(p => data.areas[p.area].startsWith(prefix));
      assert.ok(expected.length, term);
      assert.deepEqual(matches(term, source), expected, term);
    }
  }
});

test('shared 전남광주 heading does not leak across the district boundary', () => {
  const shared = matches('전남광주');
  const city = shared.filter(p => data.areas[p.area].endsWith('구'));
  const province = shared.filter(p => !city.includes(p));
  assert.ok(city.length && province.length);
  for (const term of ['광주광역시', '광주']) assert.deepEqual(matches(term), city);
  for (const term of ['전라남도', '전남']) assert.deepEqual(matches(term), province);
  for (const term of ['전남 북구', '광주 목포', '전남광양시 북구']) assert.equal(matches(term).length, 0);
  assert.deepEqual(matches('전라남도목포'), matches('목포시'));
  assert.deepEqual(matches('광주광역시북구'), matches('광주 북구'));
});

test('initials stay inside a single area, road or centre even in English', () => {
  for (const source of [atlas, english]) {
    for (const [query, literal] of [
      ['ㅅㄱㅍ ㅅㅇㅅ', '서귀포 송악산'], ['ㄴㄷㄱㅈㅈㄱㄱ', '낙동강자전거길'],
      ['강원도 ㅈㄷㅈ', '정동진'], ['ㅊㅂㅊㅈㅅㅎㄷㄱ', '청주시흥덕구'],
    ]) {
      const expected = matches(literal, source);
      assert.ok(expected.length, query);
      assert.deepEqual(matches(query, source), expected, query);
    }
    assert.equal(matches('ㅅㅇㅅㅅㅇㅅ', source).length, 0);
    assert.equal(matches('ㅈㄴㄱㅈ', source).length, 0);
  }
});

test('ordinary literal terms retain normalized bilingual matching without interpreting regex', () => {
  const target = matches('송악산', english);
  assert.equal(target.length, 1);
  assert.deepEqual(matches('SONG-AK(SAN) 서귀포', english), target);
  assert.deepEqual(matches('제주도 ㅅㅇㅅ', english), target);
  assert.equal(matches('ㄱ.*').length, 0);
  assert.equal(matches('ㄳㅅ').length, 0);
});
