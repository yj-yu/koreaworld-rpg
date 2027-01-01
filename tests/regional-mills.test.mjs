import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { inflateRawSync } from 'node:zlib';
import { boundaryTowns } from '../scripts/lib/country/town-boundaries.mjs';
import { collectLandmarks } from '../scripts/regional-services/shop-landmarks.mjs';
import { mills } from '../scripts/regional-services/mills.mjs';
import { decodeSigns } from '../scripts/regional-services/signs.mjs';
import { categories } from '../public/app-ext/regional/access/nearby.js';
import { MAX_PAGES, MAX_ROWS, PAGE_BYTES } from '../public/app-ext/regional/indexing.js';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { labels, toRow } from '../public/app-ext/regional/place.js';
import { romanizeKo } from '../src/road-name-roman.js';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
const json = path => JSON.parse(read(path));
const index = json('app-ext/regional-index.json');
const page = hash => json('korea/regional-pages/' + hash + '.json');
const rows = index.nearby.mill.flatMap(box => page(box.at(-1)));
const sign = (name, category = 0, x = 0, z = 0) => ({ name, category, x, z });
const area = '전북|무주군|무주읍';
const select = (input, locate = () => area, groups = new Map()) => [...mills(input, groups, locate)];

test('the common sign reader passes every business to the existing categories unchanged', () => {
  const input = [sign('중앙약국', 2), sign('한빛떡방앗간'), sign('무주정미소', 1), sign('별빛서점', 1)];
  const candidates = [];
  assert.deepEqual([...collectLandmarks(input, candidates, [])], input);
  assert.deepEqual(candidates, input.slice(1, 3));
  assert.deepEqual(select(candidates).map(s => s.name), ['한빛떡방앗간', '무주정미소']);
});

test('a suggestive word, hidden sign, wrong industry or uncertain rural location is insufficient', () => {
  assert.deepEqual(select([
    sign('서울떡방앗간'), sign('커피방앗간'), sign('참새와방앗간'), sign('떡방앗간'),
    sign('카페달빛떡방앗간'), sign('무주정미소'), sign('강내정미소', 1),
    sign('한빛떡방앗간', 4), sign('한빛떡방앗간', 0, NaN), sign('한빛떡방앗간', 0, 0, Infinity),
    sign('한빛\u200b떡방앗간'), sign('새봄떡방앗간<'), sign('우리떡방앗간점')
  ]), []);
  for (const locate of [() => null, () => '서울|중구|가상면', () => '전북|군산시|중앙동',
    x => x < 1 ? area : '전북|무주군|안성면']) {
    assert.deepEqual(select([sign('달빛떡방앗간', 0, .8)], locate), []);
  }
});

test('existing pins take precedence and only retained signs suppress nearby namesakes', () => {
  const groups = new Map([['bus', [['버스', -1, 1, 'bus']]]]);
  const input = [14, 49, 129, 170].map(x => sign(x === 129 ? '한빛 떡방앗간' : '한빛떡방앗간', 0, x, 1));
  assert.deepEqual(select(input, undefined, groups).map(s => s.x), [49, 170]);
});

test('every packed landmark is backed by a named sign in a published regional tile', () => {
  const locate = boundaryTowns();
  const { mTiles } = json('data/korea-atlas.json');
  const tiles = new Set(), towns = new Set(), districts = new Set();
  for (let i = 0; i < mTiles.length; i += 2) tiles.add(mTiles[i] + '_' + mTiles[i + 1]);
  const byTile = new Map();
  for (const [name, x, z, kind, id] of rows) {
    const area = locate(x, z);
    assert.match(area, /[읍면]$/);
    assert.doesNotMatch(name, /서울/);
    assert.equal(kind, 'mill');
    assert.ok(id > 0);
    districts.add(id);
    towns.add(area);
    const tile = Math.floor(x / 16000) + '_' + Math.floor(z / 16000);
    assert.ok(tiles.has(tile));
    if (!byTile.has(tile)) byTile.set(tile, new Set());
    byTile.get(tile).add([name, x, z, name.endsWith('정미소') ? 1 : 0].join('|'));
  }
  for (const [tile, pending] of byTile) {
    const [gx, gz] = tile.split('_').map(Number);
    const data = inflateRawSync(read('korea/m_' + tile + '.bin'));
    for (const { name, x, z, category } of decodeSigns(data, gx, gz)) {
      pending.delete([name, Math.round(x), Math.round(z), category].join('|'));
    }
    assert.equal(pending.size, 0, tile);
  }
  assert.ok(towns.size >= 600 && districts.size >= 130);
});

test('district, Korean, romanized and nearby search share the same bounded mill records', async () => {
  const signal = new AbortController().signal;
  assert.ok(categories.includes('mill'));
  assert.equal(index.sources.mill, 'semas');
  assert.ok(index.nearby.mill.length <= MAX_PAGES);
  for (const leaf of index.nearby.mill) {
    const bytes = read('korea/regional-pages/' + leaf.at(-1) + '.json');
    assert.ok(bytes.length <= PAGE_BYTES && JSON.parse(bytes).length <= MAX_ROWS);
  }
  for (const county of ['옹진군', '증평군', '순창군', '봉화군', '무주군']) {
    const row = rows.find(r => index.areas[r[4]].endsWith(' ' + county));
    assert.ok(row, county);
    const [name, x, z, kind, area] = row;
    const place = toRow(row, index.sources, index.areas);
    assert.equal(place[1], [labels.mill, index.areas[area], '추정 위치'].join(', '));
    for (const search of [{ kind }, { kind, area }, { query: name }, { query: romanizeKo(name) }]) {
      const result = await lookup(index, { query: '', ...search, pos: { x, z }, signal, romanize: romanizeKo }, page);
      assert.deepEqual(result.rows[0], row);
      assert.ok(result.count <= MAX_PAGES);
    }
  }
});
