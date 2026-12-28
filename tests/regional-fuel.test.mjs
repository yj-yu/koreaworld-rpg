import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { forecourts, fuelSigns } from '../scripts/regional-services/fuel-signs.mjs';
import { collectLandmarks } from '../scripts/regional-services/shop-landmarks.mjs';
import { regionalSigns } from '../scripts/regional-services/signs.mjs';
import { boundaryTowns } from '../scripts/lib/country/town-boundaries.mjs';
import { categories } from '../public/app-ext/regional/access/nearby.js';
import { labels, toRow } from '../public/app-ext/regional/place.js';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { MAX_PAGES } from '../public/app-ext/regional/indexing.js';
import { romanizeKo } from '../src/road-name-roman.js';

const area = '경북|봉화군|봉화읍';
const sign = (x, name = '해솔주유소', category = 1) => ({ name, x, z: 0, category });
const court = x => ({ x, z: 0 });
const select = (signs, sites, groups = new Map(), locate = () => area) =>
  [...fuelSigns(signs, groups, sites, locate)];

test('only valid versioned FUEL tables with estimated positions and complete records are accepted', () => {
  const b = Buffer.alloc(34);
  b.write('FUEL');
  b.writeUInt16LE(1, 4);
  b[6] = 1;
  b.writeUInt32LE(2, 8);
  b.writeInt32LE(-120, 12);
  b[33] = 8; // The second row is a charging bay.
  assert.deepEqual(forecourts(b), [court(-12)]);
  for (const bad of [b.subarray(0, 10), b.subarray(0, 33), Buffer.concat([b, Buffer.alloc(1)])]) {
    assert.throws(() => forecourts(bad), /fuel table/);
  }
  for (const offset of [0, 4, 6, 8, 11]) {
    const bad = Buffer.from(b);
    bad[offset] = 255;
    assert.throws(() => forecourts(bad), /fuel table/);
  }
});

test('a forecourt and sign must match each other uniquely across cell boundaries', () => {
  const input = [sign(-1), sign(101, '시내충전소'), sign(300, '솔약국', 2)];
  const candidates = [];
  assert.deepEqual([...collectLandmarks(input, [], candidates)], input);
  assert.deepEqual(candidates, input.slice(0, 2));
  assert.deepEqual(select([sign(-1)], [court(49)]),
    [{ name: '해솔주유소', x: -1, z: 0, source: 'semas', kind: 'fuel' }]);
  assert.deepEqual(select([sign(-1)], [court(49.1)]), []);
  assert.deepEqual(select([sign(-1)], [court(-49), court(49)]), []);
  assert.deepEqual(select([sign(-1), sign(2, '새벽주유소')], [court(0)]), []);
  assert.deepEqual(select([sign(-1), sign(2, '가스충전소')], [court(0)]), []);
  assert.deepEqual(select([sign(-1), sign(2)], [court(-50), court(0)]), []);
});

test('rural boundaries, competing map pins, hidden or ambiguous signs exclude a site', () => {
  for (const candidate of [sign(0, '현대주유소', 0), sign(0, '주유소'), sign(0, '서울주유소'),
    sign(0, '해솔LPG주유소'), sign(0, '은하주유소카페'), sign(0, '새봄주유소옛주유소'),
    sign(0, '달빛\u200b주유소'), sign(Infinity), sign(NaN)]) {
    assert.deepEqual(select([candidate], [court(1)]), []);
  }
  for (const locate of [() => null, () => '경북|안동시|중구동',
    x => x < 0 ? area : '경북|봉화군|물야면', x => x > 10 ? null : area]) {
    assert.deepEqual(select([sign(-.1)], [court(24)], undefined, locate), []);
  }
  for (const [name, x] of [['간판 옆 안내판', -15], ['앞마당 옆 정류장', 55], ['해솔 주유소', -80]]) {
    assert.deepEqual(select([sign(0)], [court(40)], new Map([['bus', [[name, x, 0]]]])), []);
  }
});

const json = path => JSON.parse(readFileSync(new URL('../public/' + path, import.meta.url)));
const index = json('app-ext/regional-index.json');
const page = hash => json('korea/regional-pages/' + hash + '.json');
const published = index.nearby.fuel.flatMap(box => page(box.at(-1)));

test('each published pin comes from a regional retail sign and one model in its township', () => {
  const source = new Set(), towns = new Set(), positions = new Set();
  for (const { name, x, z, category } of regionalSigns()) {
    if (category === 1 && name.endsWith('주유소')) source.add([name, Math.round(x), Math.round(z)].join('|'));
  }
  const locate = boundaryTowns(), models = forecourts(), used = new Set();
  for (const [name, x, z, kind, id] of published) {
    assert.ok(source.has([name, x, z].join('|')));
    assert.equal(kind, 'fuel');
    assert.ok(id > 0);
    const township = locate(x, z);
    assert.match(township, /[읍면]$/);
    towns.add(township);
    const matches = models.filter(p => Math.hypot(x - p.x, z - p.z) <= 50);
    assert.equal(matches.length, 1, name);
    const [model] = matches;
    assert.equal(locate(model.x, model.z), township);
    used.add(model);
    positions.add(x + ',' + z);
  }
  assert.equal(positions.size, published.length);
  assert.equal(used.size, published.length);
  assert.ok(towns.size >= 700);
  assert.ok(new Set(published.map(row => row[4])).size >= 130);
});

test('island and inland signs are discoverable by Hangul, Latin prefix, district and nearby', async () => {
  assert.equal(index.sources.fuel, 'semas');
  assert.ok(categories.includes('fuel'));
  const signal = new AbortController().signal;
  for (const county of ['옹진군', '순창군', '증평군', '봉화군']) {
    const row = published.find(r => index.areas[r[4]].endsWith(' ' + county));
    assert.ok(row, county);
    const [name, x, z, kind, area] = row;
    assert.equal(toRow(row, index.sources, index.areas)[1],
      [labels.fuel, index.areas[area], '추정 위치'].join(', '));
    for (const search of [{ kind }, { kind, area }, { query: name }, { query: romanizeKo(name).slice(0, -1) }]) {
      const result = await lookup(index, { pos: { x, z }, signal, query: '', romanize: romanizeKo, ...search }, page);
      assert.deepEqual(result.rows[0], row);
      assert.ok(result.count <= MAX_PAGES);
    }
  }
});
