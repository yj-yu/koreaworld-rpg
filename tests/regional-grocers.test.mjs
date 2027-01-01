import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { grocers } from '../scripts/regional-services/grocers.mjs';
import { collectLandmarks } from '../scripts/regional-services/shop-landmarks.mjs';
import { regionalSigns } from '../scripts/regional-services/signs.mjs';
import { boundaryTowns } from '../scripts/lib/country/town-boundaries.mjs';
import { groundAt } from '../scripts/lib/korea-landcover.mjs';
import { categories, nearby } from '../public/app-ext/regional/access/nearby.js';
import { districtQuery } from '../public/app-ext/regional/district/query.js';
import { regionalGuide } from '../public/app-ext/regional/guide.js';
import { MAX_PAGES, PAGE_BYTES } from '../public/app-ext/regional/indexing.js';
import { labels } from '../public/app-ext/regional/place.js';
import { romanizeKo } from '../src/road-name-roman.js';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url));
const json = file => JSON.parse(read(file));
const index = json('app-ext/regional-index.json');
const rows = kind => index.nearby[kind].flatMap(box => json('korea/regional-pages/' + box.at(-1) + '.json'));
const published = rows('grocer');
const sign = (name, x = 0, category = 1) => ({ name, x, z: 3, category });
const rural = () => '전남|신안군|흑산면';
const dry = () => [1, 2, 11, 12];
const select = (input, groups = new Map(), locate = rural, ground = dry) => [...grocers(input, groups, locate, ground)];

test('the common scan forwards the full sign stream and collects retail labels only', () => {
  const items = [sign('태도슈퍼'), sign('통일수퍼마켙'), sign('동네슈퍼', 0, 0), sign('희망약국', 0, 2),
    sign('마을떡방앗간', 0, 0), sign('서해주유소')];
  const mills = [], fuel = [], stores = [];
  assert.deepEqual([...collectLandmarks(items, mills, fuel, stores)], items);
  assert.deepEqual(stores, items.slice(0, 2));
  assert.deepEqual(mills, [items[4]]);
  assert.deepEqual(fuel, [items[5]]);
  const mixed = ['수퍼', '슈퍼마켓', '서울슈퍼', '태도슈퍼점', '식당슈퍼', '펜션수퍼', '별민박슈퍼', '밤카페슈퍼'];
  assert.deepEqual(select([...mixed.map(n => sign(n)), items[2], sign('태도슈퍼', Infinity)]), []);
});

test('rounding, missing terrain, nearby places and alternate spelling respect the original pin', () => {
  const input = [sign('태도 슈퍼', -.4), sign('태도수퍼마켓', 80), sign('태도슈퍼', 81)];
  const found = select(input);
  assert.deepEqual(found.map(p => [p.name, p.x + 0]), [['태도 슈퍼', 0], ['태도슈퍼', 81]]);
  const prior = new Map([['bus', [['정류장', -15, 3]]]]);
  assert.deepEqual(select([input[0]], prior), []);
  for (const locate of [() => null, () => '광주|남구|주월동', () => '서울|가상군|가상읍', x => x < 0 ? rural() : '전남|신안군|도초면']) {
    assert.deepEqual(select([input[0]], new Map(), locate), []);
  }
  for (const c of [13, 255]) assert.deepEqual(select(input, new Map(), rural, () => [2, c, 1, 2]), []);
});

test('all published rural groceries trace back to retail sign slots on dry ground', () => {
  const locate = boundaryTowns(), towns = new Set(), districts = new Set();
  const pending = new Set();
  for (const [name, x, z, kind, id] of published) {
    assert.equal(kind, 'grocer');
    const town = locate(x, z);
    assert.match(town, /[읍면]$/);
    assert.ok(id > 0 && index.areas[id]);
    assert(groundAt(x, z).every(c => c !== 13 && c !== 255));
    pending.add([name, x, z].join('|'));
    towns.add(town);
    districts.add(id);
  }
  assert.equal(pending.size, published.length);
  for (const { name, x, z, category } of regionalSigns()) {
    if (category === 1) pending.delete([name, Math.round(x), Math.round(z)].join('|'));
  }
  assert.equal(pending.size, 0);
  const other = new Set([...rows('market'), ...rows('traditional')].map(([, x, z]) => locate(x, z)));
  assert.ok(towns.size > 800 && districts.size >= 140);
  assert.ok([...towns].filter(t => !other.has(t)).length >= 500);
});

test('district, initials, names and nearby access use bounded on-demand pages', async t => {
  assert.ok(categories.includes('grocer'));
  assert.equal(index.sources.grocer, 'semas');
  assert.equal(districtQuery(index, '신안군 슈퍼').kind, 'grocer');
  assert.equal(districtQuery(index, 'Ongjin grocery', romanizeKo).kind, 'grocer');
  assert.equal(districtQuery(index, '신안군 전통시장').kind, 'traditional');
  const signal = new AbortController().signal;
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const file = new URL(url).pathname.split('/').at(-1);
    calls.push(file);
    if (file.startsWith('regional-')) return Response.json(json('app-ext/' + file));
    const body = read('korea/regional-pages/' + file);
    assert(body.length <= PAGE_BYTES);
    return new Response(body);
  });
  await regionalGuide('menu', { signal, query: '' });
  assert.equal(calls.length, 0, 'opening the category menu must not fetch any data');
  for (const county of ['신안군', '옹진군', '봉화군', '순창군', '증평군']) {
    const [name, x, z, kind, id] = published.find(r => index.areas[r[4]].endsWith(' ' + county));
    const pos = { x, z };
    calls.length = 0;
    const result = await nearby(['출발지', '', 'p', x, z], kind, { signal, labels });
    assert.equal(result.rows[0][0], name);
    assert.equal(result.rows[0][1], [labels.grocer, index.areas[id], '추정 위치'].join(', '));
    assert.equal(calls[0], 'regional-index.json');
    assert(calls.slice(1).every(file => index.nearby.grocer.some(box => box.at(-1) + '.json' === file)));
    assert(calls.length <= 1 + MAX_PAGES);
    const initials = name.normalize('NFD').replace(/[^ᄀ-ᄒ]/gu, '');
    for (const query of [name, romanizeKo(name), initials, county + ' 수퍼마켓']) {
      calls.length = 0;
      const result = await regionalGuide('names', { pos, query, signal, romanize: romanizeKo });
      assert.ok(result.rows.some(row => row[0] === name && row[3] === x && row[4] === z), query);
      assert.equal(calls[0], query === initials ? 'regional-initials.json' : 'regional-index.json');
      assert(calls.length <= 2 + MAX_PAGES);
    }
  }
});
