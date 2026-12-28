import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { townServices } from '../scripts/regional-services/town-services.mjs';
import { encodeTowns } from '../public/countryside/town/places.js';
import { labels, toRow } from '../public/app-ext/regional/place.js';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { nearby } from '../public/app-ext/regional/access/nearby.js';
import { candidates } from '../public/app-ext/regional/access/plan.js';
import { MAX_PAGES } from '../public/app-ext/regional/indexing.js';
import { romanizeKo } from '../src/road-name-roman.js';

const read = path => JSON.parse(readFileSync(new URL('../public/' + path, import.meta.url)));
const index = read('app-ext/regional-index.json');
const get = hash => read('korea/regional-pages/' + hash + '.json');
const rows = kind => index.nearby[kind].flatMap(leaf => get(leaf.at(-1)));
const stop = row => toRow(row, index.sources, index.areas);

test('rendered props use individual positions and require a consistent administrative area', () => {
  const group = encodeTowns([{ name: '전남|담양군|용면', places: [
    { role: 'notice', x: -12, z: 8, yaw: 1 },
    { role: 'rental', x: 12, z: -8, yaw: 3 },
    { role: 'clinic', x: 0, z: 0, yaw: 2 }
  ] }])[0];
  const border = x => x <= 0 ? '전북|순창군|복흥면' : '전남|담양군|용면';
  assert.deepEqual([...townServices([group, group], border)], [
    { name: '복흥면 안내판', x: -12, z: 8, kind: 'board', source: 'townProps' }
  ]);
  for (const district of [null, '서울|종로구|사직동']) {
    assert.deepEqual([...townServices([group], () => district)], []);
  }
  const urban = [...townServices([group], () => '경기|광주시|탄벌동')];
  assert.deepEqual(urban.map(r => r.kind), ['machinery']);
  assert.throws(() => [...townServices([['', 0, 0, [0, 0]]], border)], /Invalid town/);
});

test('every published destination matches the game placements and preserves estimated provenance', () => {
  const expected = [...townServices()];
  const dict = read('i18n/en.json');
  for (const kind of ['board', 'machinery']) {
    assert.equal(index.sources[kind], 'townProps');
    assert.ok(dict[labels[kind]]);
    const actual = rows(kind);
    const sites = expected.filter(p => p.kind === kind).map(p => [p.name, p.x, p.z, kind]);
    assert.deepEqual(actual.map(r => r.slice(0, 4)).sort(), sites.sort());
    assert.ok(new Set(actual.map(r => r[4])).size >= (kind === 'board' ? 140 : 60));
    for (const row of actual) {
      const district = index.areas[row[4]];
      assert.ok(district && !district.startsWith('서울'));
      assert.equal(stop(row)[1], [labels[kind], district, '추정 위치'].join(', '));
    }
  }
});

test('island and mountain notice boards are found by Korean and romanized prefixes', async () => {
  const boards = rows('board');
  for (const [town, district] of [['덕적면', '인천 옹진군'], ['봉화읍', '경북 봉화군'], ['복흥면', '전북 순창군']]) {
    const row = boards.find(r => r[0].startsWith(town) && index.areas[r[4]] === district);
    assert.ok(row);
    for (const query of [town, romanizeKo(town)]) {
      const result = await lookup(index, {
        query, pos: { x: row[1], z: row[2] }, romanize: romanizeKo, signal: new AbortController().signal
      }, get);
      assert.ok(result.count <= MAX_PAGES);
      assert.ok(result.rows.some(r => r[1] === row[1] && r[2] === row[2] && r[3] === 'board'));
    }
  }
});

test('Jeungpyeong connects a board and equipment yard within the existing request budget', async t => {
  const origin = stop(rows('board').find(r => r[0] === '증평읍 안내판'));
  const old = globalThis.fetch;
  t.after(() => { globalThis.fetch = old; });
  const files = [];
  globalThis.fetch = async url => {
    files.push(url.pathname);
    assert.match(url.pathname, /\/(?:app-ext\/regional-index|korea\/regional-pages\/[a-f0-9]{20})\.json$/);
    return new Response(readFileSync(url));
  };
  const result = await nearby(origin, 'machinery', { labels, signal: new AbortController().signal });
  assert.equal(files.length, 1 + result.count);
  assert.ok(result.count <= MAX_PAGES);
  assert.equal(candidates([origin], result.rows, 2000).length, 0);
  const [first] = candidates([origin], result.rows, 10000);
  assert.equal(first.row[0], '증평읍 농기계 임대소');
  assert.match(first.row[1], /충북 증평군, 추정 위치/);
});
