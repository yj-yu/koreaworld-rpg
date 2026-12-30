import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { civicKinds, civicSearch } from '../public/app-ext/search-civic.js';
import { nearbyDirectory } from '../scripts/regional-services/nearby-directory.mjs';
import { toRow } from '../public/app-ext/regional/place.js';

const root = new URL('../public/', import.meta.url);
const text = path => readFileSync(new URL(path, root), 'utf8').replaceAll('\r\n', '\n');
const directoryText = text('app-ext/regional/nearby-index.json');
const directory = JSON.parse(directoryText);
const full = JSON.parse(text('app-ext/regional-index.json'));
const leaf = hash => text('korea/regional-pages/' + hash + '.json');
const manifest = { chunkSize: 500, chunks: {} };
const examples = [
  ['village', '근처 체험마을', 'rural experience villages near me'],
  ['museum', '주변 박물관', 'nearest museum'],
  ['touristinfo', '가까운 관광 안내소', 'closest tourist information centre'],
  ['forest', '자연휴양림 주변', 'nearby recreation forests'],
  ['attraction', '관광지 근처', 'tourist attractions around here'],
  ['temple', '사찰 가까운 곳', 'a temple nearby']
];

test('named categories require an explicit near phrase and a complete type', () => {
  for (const [kind, ko, en] of examples) {
    assert.deepEqual(civicKinds(ko.normalize('NFD')), [kind]);
    assert.deepEqual(civicKinds(en.toUpperCase()), [kind]);
  }
  for (const text of ['체험마을', 'museum', 'village', 'tourist information center', '근처 체험마을앞', '주변 도서관역',
    'nearby forest', '근처 휴양림 공원', 'temple village nearby', '가까운사', 'near the museum entrance']) {
    assert.deepEqual(civicKinds(text), []);
  }
});

test('nearby directory is reproducible from the same catalog and pages', () => {
  assert.equal(nearbyDirectory(full.nearby, full.sources, leaf), directoryText);
  assert.ok(Buffer.byteLength(directoryText) <= 1536);
  assert.deepEqual(Object.keys(directory.groups), examples.map(([kind]) => kind));
  for (const [kind] of examples) {
    assert.deepEqual(directory.groups[kind][0], full.nearby[kind]);
    assert.equal(directory.sources[kind], full.sources[kind]);
  }
});

function offline(t, mock = {}) {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const path = new URL(url).pathname.split('/').at(-1);
    const body = mock[path] ?? (path === 'nearby-index.json' ? directoryText : leaf(path.slice(0, -5)));
    calls.push({ path, bytes: Buffer.byteLength(body) });
    return new Response(body);
  });
  return calls;
}

test('Korean and English nearby requests reach the same named rural places', async t => {
  const calls = offline(t);
  const world = { ...manifest };
  let first = true;
  const anchors = {
    village: [131128, -97778, '거진어촌체험휴양마을'],
    museum: [85722, -71267, '양구백자박물관'],
    touristinfo: [143833, -64732, '해맞이 관광안내소'],
    forest: [146749, -54857, '송이밸리자연휴양림'],
    attraction: [154361, 10610, '아우라지 관광지'],
    temple: [20692, -73507, '도피안사']
  };
  for (const [kind, ko, en] of examples) {
    const [x, z, expected] = anchors[kind];
    const rows = await civicSearch(ko, { x, z }, world);
    assert.equal(rows[0][0], expected);
    const count = calls.length;
    assert.ok(count <= 4 && calls.every(file => !file.path.includes('regional-index')));
    assert.deepEqual(await civicSearch(en, { x, z }, world), rows);
    assert.equal(calls.length, count * 2 - (first ? 1 : 0));
    assert.equal(calls.filter(c => c.path === 'nearby-index.json').length, first ? 1 : 0);
    first = false;
    calls.length = 0;
  }
});

test('real directory keeps all village pages that can contribute near overlapping corners', async t => {
  const calls = offline(t);
  const groups = directory.groups.village[0].map(box => JSON.parse(leaf(box[4])));
  // The three boxes overlap here, but only the first and third contain
  // reachable destinations. Compare with a scan of every source point.
  const targets = [[36000, 147250], [36000, 146189], [36000, 152977], [28740, 148000]];
  for (const [x, z] of targets) {
    calls.length = 0;
    const dist = ([, a, b]) => (a - x) ** 2 + (b - z) ** 2;
    const ranked = groups.flat().filter(row => dist(row) <= 5000 ** 2)
      .sort((a, b) => dist(a) - dist(b)).slice(0, 14);
    const rows = await civicSearch('근처 체험마을', { x, z }, manifest);
    assert.deepEqual(rows, ranked.map(row => toRow(row, directory.sources)));
    assert.ok(calls.length <= 3);
    assert.ok(calls.reduce((sum, row) => sum + row.bytes, 0) <= 65536);
  }
});

test('named search respects the radius, city mask, source, abort and asset host', async t => {
  const id = 'a'.repeat(20);
  const groups = { museum: [[[0, 0, 3001, 4000, id]], {}] };
  const doc = { ...directory, groups };
  const center = { x: 0, z: 0 };
  const onBorder = ['경계 박물관', 3000, 4000, 'museum'];
  const entries = [
    ...Array.from({ length: 16 }, (_, i) => ['구역 안 박물관', 510 + i, 20, 'museum']),
    onBorder, ['바깥 박물관', 3001, 4000, 'museum']
  ];
  const mask = { chunkSize: 500, chunks: { '1,0': {} } };
  const calls = offline(t, { 'nearby-index.json': JSON.stringify(doc), [id + '.json']: JSON.stringify(entries) });
  const q = 'nearby museum';
  assert.deepEqual(await civicSearch(q, center, mask, AbortSignal.abort()), []);
  assert.deepEqual(await civicSearch(q, { x: 501, z: 10 }, mask), []);
  assert.deepEqual(await civicSearch('museum', center, mask), []);
  assert.equal(calls.length, 0);
  let route;
  const result = await civicSearch(q, center, mask, undefined, path => {
    route = path;
    return new URL(path, 'https://example.invalid/');
  });
  assert.equal(route, 'korea/regional-pages/' + id + '.json');
  assert.deepEqual(result, [toRow(onBorder, directory.sources)]);
  assert.equal(calls.length, 2);
});

test('malformed nearby directories never start unbounded page reads', async t => {
  const region = [0, 0, 10, 10, 'd'.repeat(20)];
  const bad = { ...directory, groups: { museum: [Array(4).fill(region), {}] } };
  const calls = offline(t, { 'nearby-index.json': JSON.stringify(bad) });
  await assert.rejects(civicSearch('nearest museum', { x: 5, z: 5 }, { ...manifest }), /Too many/);
  assert.equal(calls.length, 1);
});

test('a superseded directory read cannot start a page request', async t => {
  const ctl = new AbortController();
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls++;
    ctl.abort();
    return new Response(directoryText);
  });
  const rows = await civicSearch('근처 체험마을', { x: 36000, z: 147250 }, { ...manifest }, ctl.signal);
  assert.deepEqual(rows, []);
  assert.equal(calls, 1);
});

test('oversized combined page responses fail even with no Content-Length', async t => {
  const ids = ['a'.repeat(20), 'b'.repeat(20)];
  const boxes = ids.map(hash => [0, 0, 1, 1, hash]);
  const doc = { ...directory, groups: { museum: [boxes, {}] } };
  const body = '[]'.padEnd(32500);
  const calls = offline(t, {
    'nearby-index.json': JSON.stringify(doc),
    [ids[0] + '.json']: body,
    [ids[1] + '.json']: body
  });
  await assert.rejects(civicSearch('nearby museum', { x: 0, z: 0 }, { ...manifest }), /Oversize/);
  assert.equal(calls.length, 3);
});

test('new layouts must prove a three-page bound without dropping exact ties', () => {
  const hash = 'e'.repeat(20);
  const nearby = { ...full.nearby, village: Array(4).fill([0, 0, 0, 0, hash]) };
  assert.throws(() => nearbyDirectory(nearby, full.sources, h => h === hash
    ? JSON.stringify([['경계체험마을', 0, 0, 'village']]) : leaf(h)), /budget/);
});
