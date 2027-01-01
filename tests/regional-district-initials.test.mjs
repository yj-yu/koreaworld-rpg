import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initialKey, initialQuery, MAX_PAGES } from '../public/app-ext/regional/indexing.js';
import { regionalGuide } from '../public/app-ext/regional/guide.js';
import { romanizeKo as romanize } from '../src/road-name-roman.js';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url));
const bytes = read('app-ext/regional-initials.json');
const index = JSON.parse(bytes);
const file = hash => 'korea/regional-pages/' + hash + '.json';

function session(t) {
  let reads, catalogs;
  t.mock.method(globalThis, 'fetch', async url => {
    if (String(url).endsWith('/regional-initials.json')) {
      catalogs++;
      return new Response(bytes);
    }
    const match = /^https:\/\/assets\.example\/korea\/regional-pages\/([0-9a-f]{20})\.json$/.exec(url);
    assert.ok(match, String(url));
    reads++;
    return new Response(read(file(match[1])));
  });
  return async (query, action = 'names', previous) => {
    reads = catalogs = 0;
    const result = await regionalGuide(action, {
      query, previous, romanize, signal: new AbortController().signal,
      pos: { x: 0, z: 0 }, assetUrl: path => 'https://assets.example/' + path
    });
    assert.equal(catalogs, 1);
    assert.ok(reads <= MAX_PAGES);
    return { ...result, reads };
  };
}

test('recognize separated county initials without reinterpreting ordinary names', () => {
  for (const text of ['ㄷ ㄷ ㅂㅁㄱ', 'ㄷ ㄷ', '경북 울릉군 독도', 'Ulleung-gun',
    '독도박물관', '울릉군/ㄷ ㄷ', '강원/ㄱ/ㅅ', '남해군ㄴㅎ', '남해군 ㄴㅎa', '울릉군 ' + 'ㄷ'.repeat(100)]) {
    assert.equal(initialQuery(text), text);
  }
});

test('Korean and romanized county names resolve to the same island museum', async t => {
  const search = session(t);
  const literal = await search('울릉군/ㄷㄷㅂㅁㄱ');
  assert.ok(literal.rows.some(row => row[0] === '독도박물관'));
  for (const query of ['울릉군 ㄷㄷㅂㅁㄱ', '경북 울릉군 ㄷ ㄷㅂㅁㄱ', '경상북도 울릉군   ᄃᄃᄇᄆᄀ',
    'Ulleung-gun ㄷㄷㅂㅁㄱ', '울릉군 ㄷㄷㅂㅁㄱ'.normalize('NFD')]) {
    const result = await search(query);
    assert.deepEqual(result.rows, literal.rows, query);
    assert.equal(result.reads, literal.reads);
  }
  for (const query of ['없는군 ㄷㄷㅂㅁㄱ', 'Unknown-gun ㄷㄷㅂㅁㄱ']) {
    const result = await search(query);
    assert.equal(result.reads, 0);
    assert.deepEqual(result.rows, []);
  }
});

test('the original spelling and scope survive both directions of pagination', async t => {
  const search = session(t);
  const query = '강원 ㄱ';
  const first = await search(query);
  assert.equal(first.pager.query, query);
  assert.ok(first.pager.next);
  const second = await search(query, 'names:next', first);
  assert.equal(second.pager.query, query);
  assert.ok(second.rows.length && second.rows.every(row => row[1].includes('강원 ')));
  assert.deepEqual((await search(query, 'names:prev', second)).rows, first.rows);
  assert.equal(first.pager.query, query);
  await assert.rejects(search('강원/ㄱ', 'names:next', first), /Stale/);
  await assert.rejects(search('경남 ㄱ', 'names:next', first), /Stale/);
  const explicit = await search('강원/ㄱ');
  await assert.rejects(search(query, 'names:next', explicit), /Stale/);
});

test('a real destination in every district remains inside its own initial search', async t => {
  const search = session(t);
  const sample = new Map();
  for (const [, , hash] of index.initials) {
    for (const [name, , , , id] of JSON.parse(read(file(hash)))) {
      if (!id || sample.has(id)) continue;
      const key = initialKey(name);
      if (key.length < 5 || key.length > 20) continue;
      const jamo = [...key].map(c => 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[c.charCodeAt(0) - 97]).join('');
      sample.set(id, [name, jamo]);
    }
  }
  assert.equal(sample.size, index.areas.filter(Boolean).length);
  let reads = 0;
  for (const [id, [name, jamo]] of sample) {
    const area = index.areas[id];
    const result = await search(area + ' ' + jamo);
    assert.ok(result.rows.some(row => row[0] === name), area + ' ' + name);
    assert.ok(result.rows.every(row => row[1].includes(area)));
    reads += result.reads;
  }
  t.diagnostic(JSON.stringify({ districts: sample.size, reads }));
});
