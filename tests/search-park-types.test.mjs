import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { civicKinds, civicSearch } from '../public/app-ext/search-civic.js';
import { parkTypes } from '../public/app-ext/search-civic-query.js';
import { classifyParks, parkDirectory } from '../scripts/regional-services/park-directory.mjs';

const text = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const regional = 'public/app-ext/regional/';
const read = hash => text('public/korea/regional-pages/' + hash + '.json');
const directory = text(regional + 'park-index.json');
const data = JSON.parse(text('data/places/park-types.json'));
const group = JSON.parse(text('data/places/portal-leisure.json')).groups.park;
const source = classifyParks(group, data);
const [boxes] = JSON.parse(directory).groups.park;
const key = row => JSON.stringify(row.slice(0, 3));
const points = boxes.flatMap(box => JSON.parse(read(box[4])));
const queries = ["nearest children's park", 'neighbourhood parks nearby', 'nearby pocket park',
  'cultural park near me', 'nearest waterfront park', 'sports parks nearby',
  'nearby historic park', 'urban agriculture parks around here'];

function server(t, payload = directory) {
  const files = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const name = new URL(url).pathname.split('/').at(-1);
    const body = name === 'park-index.json' ? payload : name.endsWith('-index.json')
      ? text(regional + name) : read(name.slice(0, -5));
    files.push([name, Buffer.byteLength(body)]);
    return new Response(body);
  });
  return files;
}

test('park types require an explicit proximity query, in either language', () => {
  assert.deepEqual(data.types, parkTypes);
  for (const [i, kind] of parkTypes.entries()) {
    assert.deepEqual(civicKinds(queries[i]), [kind]);
    assert.deepEqual(civicKinds(kind + ' 주변'), [kind]);
    assert.deepEqual(civicKinds(kind), []);
  }
  for (const q of ['근처 수변공원로', 'nearby historical park entrance', '도시공원', 'children’s park']) {
    assert.deepEqual(civicKinds(q), []);
  }
});

test('all directory entries, including shared edge rows, follow the source order', () => {
  assert.equal(parkDirectory(text(regional + 'walking-index.json'), read), directory);
  assert.throws(() => classifyParks({ ...group, rows: group.rows.slice().reverse() }, data));
  assert.throws(() => classifyParks(group, { ...data, codes: '9' + data.codes.slice(1) }));
  const { edges, codes } = JSON.parse(directory);
  const hashes = [...boxes.map(box => box[4]), ...edges];
  assert.equal(codes.length, hashes.length);
  for (const [i, hash] of hashes.entries()) {
    const page = JSON.parse(read(hash));
    const types = Array.from(codes[i]).flatMap(c => {
      const digit = c.charCodeAt(0) - 35;
      return [Math.floor(digit / 9), digit % 9];
    });
    assert.deepEqual(types.slice(0, page.length), page.map(p => source.get(key(p)) ?? 0));
  }
});

test('type is applied before nearest results are capped, without guessing from names', async t => {
  const files = server(t);
  for (const [i, q] of queries.entries()) {
    const type = parkTypes[i];
    const matches = points.filter(p => source.get(key(p)) === i + 1);
    const [, x, z] = matches.find(p => !p[0].replaceAll(' ', '').includes(type));
    const distance = p => (p[1] - x) ** 2 + (p[2] - z) ** 2;
    const expected = matches.filter(p => distance(p) <= 1e6)
      .sort((a, b) => distance(a) - distance(b)).slice(0, 14);
    files.length = 0;
    const world = {};
    const result = await civicSearch(q, { x, z }, world);
    assert.deepEqual(result.map(r => [r[0], r[1], r[3], r[4]]), expected.map(p => [p[0], type, p[1], p[2]]));
    assert.ok(files.length <= 3 && files.reduce((sum, [, n]) => sum + n, 0) <= 65536);
    assert.deepEqual(await civicSearch('근처 ' + type, { x, z }, world), result);
    assert.equal(files.filter(([name]) => name === 'park-index.json').length, 1);
    await civicSearch('근처 공원', { x, z }, world);
    assert.ok(files.some(([name]) => name === 'walking-index.json'));
  }
});

test('stale classification data cannot silently become a generic park search', async t => {
  const doc = JSON.parse(directory);
  doc.codes = [];
  server(t, JSON.stringify(doc));
  const [, x, z] = points[0];
  await assert.rejects(civicSearch(queries[0], { x, z }, {}), /classification/);
});

test('nearer parks of other types do not displace a match at one kilometre', async t => {
  const hash = '0'.repeat(20);
  const rows = Array.from({ length: 16 }, (_, i) => ['가까운 공원' + i, i, 0, 'park', 1]);
  rows.push(['달맞이공원', 600, 800, 'park', 1], ['바깥공원', 601, 800, 'park', 1]);
  const doc = JSON.parse(directory);
  doc.groups.park = [[[0, 0, 601, 800, hash]], {}];
  doc.codes = [String.fromCharCode(35 + 9 + 1).repeat(8) + String.fromCharCode(35 + 5 * 9 + 5)];
  t.mock.method(globalThis, 'fetch', async url =>
    new Response(JSON.stringify(String(url).endsWith(hash + '.json') ? rows : doc)));
  const pos = { x: 0, z: 0 };
  const result = await civicSearch('근처 수변공원', pos, {});
  assert.deepEqual(result, [['달맞이공원', '수변공원', 'p', 600, 800]]);
  assert.deepEqual(await civicSearch('nearby waterfront parks', pos, { chunks: { '1,1': true } }), []);
  const request = new AbortController();
  request.abort();
  assert.deepEqual(await civicSearch('수변공원 주변', pos, {}, request.signal), []);
});
