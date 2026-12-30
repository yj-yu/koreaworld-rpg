import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { browseNames, nameSearch } from '../public/app-ext/regional/district/query.js';
import { compact, initialPrefix, initialKey } from '../public/app-ext/regional/indexing.js';
import { romanizeKo } from '../src/road-name-roman.js';

const read = file => JSON.parse(readFileSync(new URL('../public/' + file + '.json', import.meta.url)));
const index = read('app-ext/regional-index');
const initial = read('app-ext/regional-initials');
const page = hash => read('korea/regional-pages/' + hash);
const options = query => ({
  query, pos: { x: 300, z: -420 }, romanize: romanizeKo,
  signal: new AbortController().signal, initials: initialPrefix(query)
});

test('ties survive three-leaf boundaries, movement and repeated page turns', async () => {
  const catalog = { ...index, ko: Array.from({ length: 7 }, (_, i) => ['중앙', '중앙힣', i]) };
  const rows = catalog.ko.map((_, i) => Array.from({ length: 19 }, (_, j) =>
    ['중앙', 100, 200, 'school', 1 + i * 19 + j]));
  const args = options('중앙');
  const seen = [], batches = [];
  let previous;
  do {
    const result = await browseNames(catalog, previous ? 'names:next' : 'names',
      { ...args, previous }, i => rows[i]);
    assert.ok(result.count <= 3 && result.rows.length <= 14);
    seen.push(...result.rows);
    batches.push(result.rows);
    previous = result;
    args.pos.x += 800;
  } while (previous.pager.next);
  assert.deepEqual(seen, rows.flat());
  assert.equal(previous.pager.pos.x, 300);
  assert.ok(!JSON.stringify(previous.pager).includes('school'));
  batches.pop();
  while (batches.length) {
    previous = await browseNames(catalog, 'names:prev', { ...args, previous }, i => rows[i]);
    assert.deepEqual(previous.rows, batches.pop());
  }
  await assert.rejects(browseNames(catalog, 'names:prev', { ...args, previous }));
  await assert.rejects(browseNames(catalog, 'names:next', { ...options('변경'), previous }));
});

test('qualified fallback shares the original read budget and skips the old full name probe', async () => {
  const id = index.areas.indexOf('경북 울릉군');
  const catalog = { ...index, ko: [['독', '독힣', 0], ['독', '독힣', 1], ['독', '독힣', 2], ['울', '울힣', 3]] };
  const args = options('울릉 독도');
  const calls = [];
  const get = i => {
    calls.push(i);
    return i === 3 ? [] : Array.from({ length: 10 }, (_, j) => ['독도', 10 * i + j, 0, 'island', id]);
  };
  const a = await browseNames(catalog, 'names', args, get);
  const b = await browseNames(catalog, 'names:next', { ...args, previous: a }, get);
  const c = await browseNames(catalog, 'names:next', { ...args, previous: b }, get);
  assert.deepEqual(calls, [3, 0, 1, 0, 1, 2]);
  assert.deepEqual([a, b, c].map(p => p.rows.length), [14, 6, 10]);
  assert.equal(c.pager.next, undefined);
  assert.equal(new Set([...a.rows, ...b.rows, ...c.rows].map(r => r[1])).size, 30);
});

test('Korean, romanized and initial queries retain first-page ranking and reach every match', async t => {
  for (const query of ['중앙', 'jungang', 'ㅈㅇ', '전남/중앙', '강원도/ㅈㅇ']) {
    const args = options(query);
    const catalog = args.initials ? initial : index;
    const key = args.initials ? 'initials' : query === 'jungang' ? 'en' : 'ko';
    const prefix = args.initials || compact(query.split('/').at(-1));
    const rows = [];
    for (const [lo, hi, hash] of catalog[key]) {
      if (hi < prefix || lo > prefix + '\uffff') continue;
      for (const row of page(hash)) {
        const name = row[0];
        const code = args.initials ? initialKey(name) : compact(key === 'en' ? romanizeKo(name) : name);
        const area = catalog.areas[row[4]] || '';
        if (query.startsWith('전남/') && (!area.startsWith('전남광주 ') || area.endsWith('구'))) continue;
        if (query.startsWith('강원도/') && !area.startsWith('강원 ')) continue;
        if (code.startsWith(prefix)) rows.push(JSON.stringify(row));
      }
    }
    const seen = [];
    let previous;
    do {
      const result = await browseNames(catalog, previous ? 'names:next' : 'names', { ...args, previous }, page);
      if (!previous) assert.deepEqual(result.rows, (await nameSearch(catalog, args, page)).rows);
      assert.ok(result.count <= 3 && result.rows.length <= 14);
      seen.push(...result.rows.map(r => JSON.stringify(r)));
      previous = result;
      assert.ok((previous.pager?.history.length || 0) < 1000);
    } while (previous.pager?.next);
    assert.deepEqual(seen.sort(), rows.sort(), query);
    t.diagnostic(query + ' ' + seen.length);
  }
});
