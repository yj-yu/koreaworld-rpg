import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { serviceAreas } from '../public/app-ext/regional/district/query.js';

const index = JSON.parse(readFileSync(new URL('../public/app-ext/regional-index.json', import.meta.url)));
const find = area => serviceAreas(index, area + ' 약국');
const names = area => find(area)?.map(choice => choice.name);
const initials = s => [...s].map(c => String.fromCharCode(0x1100 +
  Math.floor((c.charCodeAt(0) - 0xac00) / 588))).join('');

test('county homonyms, ward scopes and provincial aliases', () => {
  for (const [scope, expected] of [
    ['ㄱㅇ ㄱㅅㄱ', '강원 고성군'], ['ㄱㄴ ㄱㅅㄱ', '경남 고성군'],
    ['ㄱㅇ 고성', '강원 고성군'], ['ㄱㅅㄴㄷ ㄱㅅㄱ', '경남 고성군'],
    ['ㄱㄱ ㅅㅇ ㅇㅌ', '경기 수원시 영통구'], ['ㅅㅇ ㅇㅌ', '경기 수원시 영통구'],
    ['강원 ㄱㅅ', '강원 고성군']
  ]) assert.deepEqual(names(scope), [expected], scope);
  assert.deepEqual(find('ㄱㄱ ㅅㅇㅅ'), find('경기 수원시'));
  assert.deepEqual(find('ㄱ ㅅㄱ'), find('ㄱㅅㄱ'));
  for (const bad of [ 'ㄱㅇ/ㄱㅅ', 'ㄱㅇ 강릉 중앙', 'ㄱㅇ ㄱㅅㄱㄱ']) {
    assert.equal(find(bad), undefined, bad);
  }
});

test('every full provincial scope retains the original district and directory', () => {
  for (let id = 1; id < index.areas.length; id++) {
    const area = index.areas[id];
    if (!area?.includes(' ')) continue;
    const scope = area.split(' ').map(initials).join(' ');
    const match = find(scope)?.find(choice => choice.ids.has(id));
    assert.equal(match?.name, area, scope + ' -> ' + area);
    assert.equal(index.districts[match.province][0], area.split(' ')[0]);
  }
});

test('particles preserve each administrative unit, including ambiguous initials', () => {
  for (const area of ['ㄱㅇ ㄱㅅ', 'ㄱㄴ ㄱㅅ', 'ㄱㅅㄴㄷ 고성군', 'ㄱㄱ ㅅㅇ ㅇㅌ', 'ㅅㅇ ㅇㅌ', 'ㄱㅅ']) {
    const expected = find(area);
    assert.ok(expected);
    for (const ending of ['에 있는 약국', '에서약국찾기', ' 의 약국', ' 약국 찾기']) {
      assert.deepEqual(serviceAreas(index, area + ending), expected, area + ending);
    }
  }
  for (const text of ['ㄱㅇ ㄱㅅ에 있는 중앙약국', 'ㄱㅇ/ㄱㅅ의약국', '고성약국 찾기', '강원 고성군 약국 찾기 찾기']) {
    assert.equal(serviceAreas(index, text), undefined, text);
  }
});

test('natural service phrases select the same directories across the catalog', () => {
  for (const area of index.areas.slice(1)) {
    if (!area.includes(' ')) continue;
    const scope = area.split(' ').map(initials).join(' ');
    const expected = serviceAreas(index, scope + ' 버스 정류장');
    assert.ok(expected, area);
    assert.deepEqual(serviceAreas(index, scope + '에 있는 버스 정류장 찾기'), expected, area);
    assert.deepEqual(serviceAreas(index, scope + '에서버스정류장'), expected, area);
  }
});
