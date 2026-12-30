import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { hamletName, consistentArea } from '../scripts/regional-services/hamlet-names.mjs';
import { matchHamlets } from '../scripts/regional-services/hamlets.mjs';
import { boundaryTowns } from '../scripts/lib/country/town-boundaries.mjs';
import { O } from '../scripts/lib/korea-cells.mjs';
import { labels, toRow } from '../public/app-ext/regional/place.js';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { nearby } from '../public/app-ext/regional/access/nearby.js';
import { MAX_PAGES } from '../public/app-ext/regional/indexing.js';
import { romanizeKo } from '../src/road-name-roman.js';
import { decodeVillages } from '../public/countryside/village-format.js';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url));
const json = file => JSON.parse(read(file));
const index = json('app-ext/regional-index.json');
const page = hash => json('korea/regional-pages/' + hash + '.json');
const rows = kind => index.nearby[kind].flatMap(box => page(box.at(-1)));
const gates = rows('hamlet');
const area = '경북|봉화군|봉화읍';
const stop = (name, x) => ({
  name, lat: O.lat, lon: O.lon + x / O.kx, city: '경상북도 봉화군'
});
const village = x => ({ x: x + 40, z: 10, gate: { x, z: 0 }, area });
const match = (stops, towns = [village(0)], locate = () => area, existing = []) =>
  [...matchHamlets(towns, stops, locate, existing)];

test('retain locality names and reject direction, transit and property labels', () => {
  assert.equal(hamletName('대사1리 마을회관'), '대사1리');
  assert.equal(hamletName('명진마을입구'), '명진마을');
  assert.equal(hamletName('매정리회관'), '매정리');
  for (const label of ['마을회관', '삼거리', '새다리', '적덕1리(봉화방면)', '아파트마을',
    '작은마을.큰마을', '마을입구', '명진마을\n', '폐지1리', '장안2리종점']) {
    assert.equal(hamletName(label), undefined, label);
  }
  assert.ok(consistentArea('강원특별자치도 고성군', '강원|고성군|현내면'));
  assert.ok(!consistentArea('경상남도 고성군', '강원|고성군|현내면'));
  assert.ok(consistentArea('전남광주통합특별시', '전남|신안군|암태면'));
  assert.ok(!consistentArea('서울특별시', '서울|종로구|사직동'));
});

test('only unique gate matches survive boundary, duplicate and collision checks', () => {
  const s = stop('문단1리', 70);
  assert.deepEqual(match([s, stop(s.name, 65)], [village(0), village(0)]),
    [{ name: '문단1리 (봉화읍)', x: 0, z: 0, kind: 'hamlet', source: 'villageGates' }]);
  assert.deepEqual(match([stop(s.name, 101)]), []);
  assert.deepEqual(match([s, stop('적덕1리', 55)]), []);
  assert.deepEqual(match([s], [village(0), village(120)]), []);
  for (const point of [0, 40, 70]) {
    assert.deepEqual(match([s], undefined, x => Math.abs(x - point) < 1 ? null : area), []);
  }
  for (const [kind, metres] of [['bus', 30], ['board', 15], ['village', 100]]) {
    const withPin = x => match([s], undefined, undefined, [[kind, [['pin', x, 0]]]]);
    assert.deepEqual(withPin(metres), []);
    assert.equal(withPin(metres + 1).length, 1);
  }
});

test('every indexed gate is a rendered village entrance in its stated township', () => {
  const locate = boundaryTowns(), source = json('data/country/index.json');
  const byPosition = new Map(gates.map(row => [row[1] + ',' + row[2], row]));
  const unique = new Set();
  assert.equal(byPosition.size, gates.length);
  assert.ok(gates.length > 1300 && new Set(gates.map(r => r[4])).size >= 130);
  for (const key of source.tiles) {
    const [gx, gz] = key.split('_').map(Number);
    for (const v of decodeVillages(gx, gz, read('data/country/v_' + key + '.bin'))) {
      // Some adjacent housing clusters use the same road entrance.
      // A small cluster cannot prove or disprove the qualifying neighbour.
      if (v.houses < 10 || v.yards.length < 3) continue;
      const pos = Math.round(v.gate.x) + ',' + Math.round(v.gate.z);
      const row = byPosition.get(pos);
      if (!row) continue;
      const [name, x, z, kind, id] = row;
      const district = source.towns[v.town];
      assert.equal(locate(x, z), district);
      assert.equal(locate(v.x, v.z), district);
      assert.ok(name.endsWith(' (' + district.split('|')[2] + ')'));
      assert.ok(id && !unique.has(id + ':' + name));
      unique.add(id + ':' + name);
      assert.equal(kind, 'hamlet');
      assert.match(toRow(row, index.sources, index.areas)[1], /마을 어귀, .+, 추정 위치$/);
      byPosition.delete(pos);
    }
  }
  assert.equal(byPosition.size, 0);
  assert.equal(index.sources.hamlet, 'villageGates');
  assert.equal(json('i18n/en.json')[labels.hamlet], 'Village entrances');
});

test('island and county name lookup and nearby planning use only bounded catalog pages', async t => {
  const signal = new AbortController().signal;
  const old = globalThis.fetch;
  t.after(() => { globalThis.fetch = old; });
  let reads = 0;
  globalThis.fetch = async url => {
    assert.match(url.pathname, /\/(?:app-ext\/regional-index|korea\/regional-pages\/[a-f0-9]{20})\.json$/);
    reads++;
    return new Response(readFileSync(url));
  };
  for (const county of ['옹진군', '순창군', '봉화군', '증평군', '신안군']) {
    const row = gates.find(r => index.areas[r[4]].endsWith(county));
    assert.ok(row, county);
    const [name, x, z] = row;
    for (const query of [name, romanizeKo(name)]) {
      const result = await lookup(index, { query, pos: { x, z }, signal, romanize: romanizeKo }, page);
      assert.deepEqual(result.rows[0], row);
      assert.ok(result.count <= MAX_PAGES);
    }
    reads = 0;
    const matches = await nearby(['출발', '', 'p', x + 60, z], 'hamlet', { labels, signal });
    assert.equal(reads, 1 + matches.count);
    assert.ok(matches.count <= MAX_PAGES);
    assert.equal(matches.rows[0][0], name);
  }
});
