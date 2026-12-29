import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { civicSearch, civicKinds } from '../public/app-ext/search-civic.js';
import { playKinds } from '../public/app-ext/search-civic-query.js';
import { playDirectory, playTree } from '../scripts/regional-services/play-directory.mjs';

const text = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const read = hash => text('public/korea/regional-pages/' + hash + '.json');
const directory = text('public/app-ext/regional/play-index.json');
const queries = ['play structures nearby', 'nearest swing', 'seesaws near me',
  'closest playground slide', 'rocking play equipment around here', 'nearby playground'];
const points = new Map();
const tree = JSON.parse(directory).tree;
const leafPins = new Map();

function server(t, index = directory, leaf) {
  const reads = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const name = new URL(url).pathname.split('/').at(-1);
    const body = name === 'play-index.json' ? index : leaf ?? read(name.slice(0, -5));
    reads.push([name, Buffer.byteLength(body)]);
    return new Response(body);
  });
  return reads;
}

test('search phrases require a scope and preserve park classifications and place names', () => {
  assert.deepEqual(playKinds, JSON.parse(text('data/places/park-play.json')).kinds);
  for (const [i, kind] of playKinds.entries()) {
    assert.deepEqual(civicKinds(queries[i]), [kind]);
    assert.deepEqual(civicKinds('근처 ' + kind), [kind]);
    assert.deepEqual(civicKinds(kind), []);
  }
  assert.deepEqual(civicKinds('주변 어린이공원'), ['어린이공원']);
  assert.deepEqual(civicKinds('어린이 놀이터 주변'), ['놀이터']);
  for (const name of ['근처 그네보호대', 'nearby Swing Cafe', 'slide', '미끄럼틀길']) {
    assert.deepEqual(civicKinds(name), []);
  }
});

function collect(node) {
  if (Array.isArray(node)) {
    collect(node[2]);
    collect(node[3]);
    return;
  }
  const body = read(node);
  assert.ok(Buffer.byteLength(body) <= 12288);
  const pins = new Set();
  leafPins.set(node, pins);
  for (const row of JSON.parse(body)) {
    pins.add(row[1] + ',' + row[2]);
    const key = JSON.stringify(row.slice(0, 3));
    if (points.has(key)) assert.deepEqual(row, points.get(key));
    points.set(key, row);
  }
}
collect(tree);

test('each dated page regenerates from the reviewed spatial directory', () => {
  const boxes = JSON.parse(text('public/app-ext/regional-index.json')).nearby.park;
  const replay = playDirectory(boxes, read, rows => {
    const body = JSON.stringify(rows) + '\n';
    const hash = createHash('sha256').update(body).digest('hex').slice(0, 20);
    assert.equal(read(hash), body);
    return hash;
  });
  assert.equal(replay, directory);
  assert.ok(Buffer.byteLength(directory) <= 4096 && points.size > 3000);
  assert.throws(() => playTree(Array(300).fill(['x', 10, 10]), () => ''), /Cannot fit/);
});

test('the split keeps every candidate within exactly one kilometre on either side', () => {
  for (const [, x, z] of points.values()) {
    for (const [dx, dz] of [[0, 0], [1000, 0], [-1000, 0], [0, 1000], [0, -1000]]) {
      let node = tree;
      while (Array.isArray(node)) node = node[(node[0] === 1 ? x + dx : z + dz) <= node[1] ? 2 : 3];
      assert.ok(leafPins.get(node).has(x + ',' + z));
    }
  }
});

test('every equipment type matches an unpartitioned distance scan in both languages', async t => {
  const files = server(t);
  for (const [i, q] of queries.entries()) {
    const world = {};
    const matching = [...points.values()].filter(r => r[3] & (1 << i));
    const [, x, z] = matching.find(([name]) => !name.includes(playKinds[i]));
    const distance = r => (r[1] - x) ** 2 + (r[2] - z) ** 2;
    const expected = matching.filter(r => distance(r) <= 1000000)
      .sort((a, b) => distance(a) - distance(b) || a[1] - b[1] || a[2] - b[2]).slice(0, 14);
    files.length = 0;
    const rows = await civicSearch(q, { x, z }, world);
    assert.deepEqual(rows.map(r => [r[0], r[3], r[4]]), expected.map(r => r.slice(0, 3)));
    rows.forEach((row, j) => assert.ok(row[1].endsWith([playKinds[i], '자료 기준일', expected[j][4]].join(', '))));
    assert.equal(files.length, 2);
    assert.ok(files[0][1] + files[1][1] <= 16384);
    assert.deepEqual(await civicSearch('주변 ' + playKinds[i], { x, z }, world), rows);
    assert.equal(files.length, 3);
  }
});

test('cancellation and Seoul exclusions do not transfer equipment data', async t => {
  const reads = server(t);
  const pos = { x: 0, z: 0 };
  assert.deepEqual(await civicSearch(queries[1], pos, {}, AbortSignal.abort()), []);
  assert.deepEqual(await civicSearch(queries[1], pos, { chunks: { '0,0': true } }), []);
  assert.equal(reads.length, 0);
});

test('malformed dates, oversized leaves and inconsistent directory versions fail closed', async t => {
  const pos = { x: 0, z: 0 };
  for (const [index, payload] of [['{"version":2}', '[]'], [directory, ' '.repeat(12289)],
    [directory, JSON.stringify([['test', 0, 0, 2, '2025-02-30']])]]) {
    server(t, index, payload);
    await assert.rejects(civicSearch('근처 그네', pos, {}));
    t.mock.restoreAll();
  }
});

test('rank after applying the equipment mask, distance limit and Seoul boundary', async t => {
  const pos = { x: 0, z: 0 };
  const pins = Array.from({ length: 20 }, (_, i) => ['p' + i, 600 + i, 0, 2, '2026-03-01']);
  pins.unshift(['different', 1, 0, 4, '2026-01-01'], ['Seoul', -1, 0, 2, '2026-03-01']);
  const reads = server(t, directory, JSON.stringify(pins.reverse()));
  const rows = await civicSearch('근처 그네', pos, { chunks: { '-1,0': true } });
  assert.equal(reads.length, 2);
  assert.deepEqual(rows.map(r => r[0]), Array.from({ length: 14 }, (_, i) => 'p' + i));
  assert.equal((await civicSearch('근처 그네', { x: -400, z: 0 }, { chunks: { '-1,0': false } }))
    .some(r => r[0] === 'p0'), true);
  assert.deepEqual(await civicSearch('근처 그네', { x: -1002, z: 0 }, {}), []);
});
