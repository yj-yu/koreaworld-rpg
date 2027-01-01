import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { romanizeKo } from '../src/road-name-roman.js';
import { areaPrefix, serviceAreas } from '../public/app-ext/regional/district/query.js';

const index = JSON.parse(readFileSync(new URL('../public/app-ext/regional-index.json', import.meta.url)));

test('the prefix is stable before liaison, nasalization, aspiration and palatalization', () => {
  for (const word of ['속초', '광역시', '종로', '울릉', '전라', '석남', '축령', '좋다', '같이', '굳이', '앉아']) {
    const prefix = romanizeKo.leadingSounds(word[0]);
    assert.ok(prefix && romanizeKo(word).startsWith(prefix), word);
  }
  assert.equal(romanizeKo.leadingSounds('A'), '');
});

test('abbreviated, ambiguous and multi-part Latin queries agree with exhaustive district matching', t => {
  let full = 0, fast = 0;
  const all = s => { full++; return romanizeKo(s); };
  const filtered = s => { fast++; return romanizeKo(s); };
  filtered.leadingSounds = romanizeKo.leadingSounds;
  const queries = new Set(['Gwangju', 'Gwangjugwangyeoksi', 'Jeonnam', 'Jeollanamdo',
    'Gyeongsangnamdo Goseong', 'Gangwon-do Goseong', 'Jeju-do', 'Sejong', 'NotAPlace']);
  for (const area of index.areas.filter(Boolean)) {
    const words = area.split(' ');
    queries.add(words.map(romanizeKo).join('-'));
    for (const word of words) {
      queries.add(romanizeKo(word));
      if (word.length > 2 && /[시군구]$/.test(word)) queries.add(romanizeKo(word.slice(0, -1)));
    }
  }
  for (const q of queries) {
    const category = q + ' bus stop';
    assert.deepEqual(serviceAreas(index, category, filtered), serviceAreas(index, category, all), q);
    const scoped = q + ' / school';
    assert.deepEqual(areaPrefix(index, scoped, filtered), areaPrefix(index, scoped, all), q);
  }
  assert.ok(fast < full / 3, 'reject unrelated districts before romanizing their full names');
  t.diagnostic(JSON.stringify({ queries: queries.size, full, fast }));
});

test('an injected dictionary can use unrelated English exonyms', () => {
  const dictionary = s => s === '봉화군' ? 'Pine County' : romanizeKo(s);
  const spell = s => dictionary(s).replaceAll(' ', '');
  const result = serviceAreas(index, 'Pine County school', spell);
  assert.deepEqual(result.map(match => match.name), ['경북 봉화군']);
});

test('a custom English county name also works in reverse service searches and scoped names', () => {
  const dictionary = s => s === '봉화군' ? 'Pine County' : romanizeKo(s);
  const match = serviceAreas(index, 'school in Pine County', dictionary);
  assert.deepEqual(match.map(m=>m.name), ['경북 봉화군']);
  assert.equal(serviceAreas(index, 'Pine City school', dictionary), undefined);
  const scoped = areaPrefix(index, 'Pine County / school', dictionary);
  assert.deepEqual(scoped.ids,match[0].ids);
});
