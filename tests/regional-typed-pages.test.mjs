import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { regionalGuide } from '../public/app-ext/regional/guide.js';
import { serviceAreas } from '../public/app-ext/regional/district/query.js';
import { MAX_PAGES } from '../public/app-ext/regional/indexing.js';
import { toRow } from '../public/app-ext/regional/place.js';
import { romanizeKo } from '../src/road-name-roman.js';

const root = new URL('../public/', import.meta.url);
const read = file => JSON.parse(readFileSync(new URL(file, root)));
const index = read('app-ext/regional-index.json');
const page = hash => read('korea/regional-pages/' + hash + '.json');

function browser(t, query) {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    calls.push(String(url));
    return new Response(readFileSync(url));
  });
  const options = { query, pos: { x: 30200, z: 212000 }, signal: new AbortController().signal,
    romanize: romanizeKo, enN: text => text };
  async function open(action) {
    calls.length = 0;
    const result = await regionalGuide(action, options);
    assert.ok(calls.length <= MAX_PAGES + 2, 'index, province and at most three leaves');
    assert.equal(new Set(calls).size, calls.length);
    assert.ok(result.rows.length <= 14);
    options.previous = result;
    return result;
  }
  return { options, open, calls };
}

// Compare multisets so co-located destinations with identical names count
// separately. Derive membership from the raw catalog, independently of bounds.
function members({ kind, ids }) {
  return index.nearby[kind].flatMap(box => page(box.at(-1))).filter(row => ids.has(row[4]))
    .map(row => JSON.stringify(toRow(row, index.sources, index.areas))).sort();
}

for (const query of ['신안군 섬', 'Suwon library', '강원 산', '제주 제주시 버스 정류장']) {
  test('typed district pages exhaust exactly the matching leaves: ' + query, async t => {
    const { open, options } = browser(t, query);
    const choices = serviceAreas(index, query, romanizeKo);
    assert.equal(choices.length, 1);
    const all = members(choices[0]);
    assert.ok(all.length > 14);
    let result = await open('names');
    const seen = [];
    for (;;) {
      assert.ok(result.rows.length);
      const from = seen.length + 1;
      seen.push(...result.rows.map(row => JSON.stringify(row)));
      assert.ok(seen.length <= all.length);
      assert.ok(result.head.includes('(' + from + '-' + seen.length + '/' + all.length + ')'));
      assert.equal(result.head.includes('scope:0:prev'), from > 1);
      assert.ok(!result.district, 'typed searches release decoded directory');
      if (!result.head.includes('scope:0:next')) break;
      options.pos.x += 1000;
      result = await open('scope:0:next');
    }
    assert.deepEqual(seen.sort(), all);
    await assert.rejects(open('scope:0:next'), /Bad district page/);
  });
}

test('nearby round trip preserves the typed cursor and frozen ranking, new input invalidates it', async t => {
  const { open, options, calls } = browser(t, '신안군 섬');
  const first = await open('names');
  assert.equal(calls.length, 3);
  assert.equal(first.rows.length, 14);
  const second = await open('scope:0:next');
  options.pos = { x: -90000, z: -70000 };
  await open('access:choose');
  const restored = await open('access:back');
  assert.deepEqual(restored.rows, second.rows);
  const third = await open('scope:0:next');
  assert.deepEqual((await open('scope:0:prev')).rows, second.rows);
  assert.deepEqual((await open('scope:0:prev')).rows, first.rows);
  await open('scope:0:next');
  assert.deepEqual((await open('scope:0:next')).rows, third.rows);
  options.query = '영월군 산';
  await assert.rejects(open('scope:0:prev'), /Stale/);
  assert.equal(calls.length, 0);
  assert.equal((await open('names')).pager.current.start, 0);
});

test('ambiguous district buttons select a fresh cursor, including after a page turn', async t => {
  const query = '고성 버스 정류장';
  const { open } = browser(t, query);
  const choices = serviceAreas(index, query);
  assert.equal(choices.length, 2);
  assert.match((await open('names')).head, /scope:1/);
  await open('scope:0');
  const next = await open('scope:0:next');
  assert.equal(next.pager.action, 'scope:0');
  assert.ok(next.rows.every(row => row[1].includes(choices[0].name)));
  const other = await open('scope:1');
  assert.equal(other.pager.current.start, 0);
  assert.ok(other.rows.every(row => row[1].includes(choices[1].name)));
});
