import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { civicSearch, civicKinds } from '../public/app-ext/search-civic.js';
import { walkingDirectory } from '../scripts/regional-services/walking-directory.mjs';

const raw = path => readFileSync(new URL('../public/' + path, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const catalog = JSON.parse(raw('app-ext/regional-index.json'));
const body = raw('app-ext/regional/walking-index.json');
const walking = JSON.parse(body);
const leaf = id => raw('korea/regional-pages/' + id + '.json');
const gonggeun = { x: 86740, z: 4155 };

function files(t, overrides = {}) {
  const log = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const name = new URL(url).pathname.split('/').at(-1);
    const value = overrides[name] ?? raw((name.endsWith('-index.json') ? 'app-ext/regional/' : 'korea/regional-pages/') + name);
    log.push([name, Buffer.byteLength(value)]);
    return new Response(value);
  });
  return log;
}

test('park and public toilet keywords are explicit, complete proximity searches', () => {
  for (const q of ['화장실', '공원', 'park', 'park road nearby', 'park and ride near me', '근처 공원로', '주변 화장실길']) {
    assert.deepEqual(civicKinds(q), []);
  }
  for (const q of ['공중 화장실 주변', '가까운 화장실', 'nearest public toilet', 'washrooms near me']) {
    assert.deepEqual(civicKinds(q), ['restroom']);
  }
  for (const q of ['공원 가까운 곳', '주변공원', 'nearby parks', 'a public park around here']) {
    assert.deepEqual(civicKinds(q), ['park']);
  }
});

test('Gonggeun parks and dated public toilets use one small directory per world', async t => {
  const log = files(t);
  const world = {};
  const toilets = await civicSearch('근처 화장실', gonggeun, world);
  assert.equal(toilets[0][0], '학담 공중화장실');
  assert.match(toilets[0][1], /2017~2020/);
  assert.deepEqual(await civicSearch('public restrooms near me', gonggeun, world), toilets);
  assert.equal((await civicSearch('nearest park', gonggeun, world))[0][0], '학담소공원');
  assert.equal(log.filter(([name]) => name.endsWith('-index.json')).length, 1);
  assert.equal(log[0][0], 'walking-index.json');
  await civicSearch('nearby museum', gonggeun, world);
  assert.equal(log.filter(([name]) => name === 'nearby-index.json').length, 1);
  await civicSearch('근처 공원', gonggeun, {});
  assert.equal(log.filter(([name]) => name === 'walking-index.json').length, 2);
});

test('small boundary pages reuse map records exactly and never duplicate one another', () => {
  const seen = new Set();
  const rebuilt = walkingDirectory(catalog.nearby, catalog.sources, leaf, rows => {
    const text = JSON.stringify(rows) + '\n';
    const hash = createHash('sha256').update(text).digest('hex').slice(0, 20);
    assert.equal(leaf(hash), text);
    for (const row of rows) {
      const id = JSON.stringify(row);
      assert.ok(!seen.has(id));
      seen.add(id);
    }
    return hash;
  });
  assert.equal(rebuilt, body);
  assert.ok(Buffer.byteLength(body) <= 6144);
});

test('walking pages past bit 31, corners and shared boundaries match a full scan', async t => {
  const log = files(t);
  for (const [kind, [boxes, overrides]] of Object.entries(walking.groups)) {
    const points = boxes.flatMap(box => JSON.parse(leaf(box[4])));
    const queries = [boxes.at(-1).slice(0, 2)];
    for (const key of Object.keys(overrides)) {
      const overlap = key.split(',').map(i => boxes[i]);
      const left = Math.max(...overlap.map(box => box[0])) - 1000;
      const right = Math.min(...overlap.map(box => box[2])) + 1000;
      const top = Math.max(...overlap.map(box => box[1])) - 1000;
      const bottom = Math.min(...overlap.map(box => box[3])) + 1000;
      queries.push([left, top], [right, bottom], [(left + right) / 2, (top + bottom) / 2]);
    }
    for (const [x, z] of queries) {
      log.length = 0;
      const result = await civicSearch('nearest ' + kind, { x, z }, {});
      const distance = ([, a, b]) => (x - a) ** 2 + (z - b) ** 2;
      const expected = points.filter(row => distance(row) <= 1000 ** 2).sort((a, b) => distance(a) - distance(b));
      assert.equal(result.length, Math.min(expected.length, 14));
      for (const [i, [name, , , a, b]] of result.entries()) {
        assert.equal(distance([name, a, b]), distance(expected[i]));
        assert.ok(expected.some(row => row[0] === name && row[1] === a && row[2] === b));
      }
      assert.ok(log.length <= 3 && log.reduce((n, [, bytes]) => n + bytes, 0) <= 65536);
    }
  }
});

test('a corrupt walking selection cannot trigger extra requests or omit the distance check', async t => {
  const boxes = Array(3).fill([0, 0, 0, 0, 'a'.repeat(20)]);
  const overrides = { '0,1,2': [0, 1, 2] };
  const doc = { ...walking, groups: { park: [boxes, overrides] } };
  const mock = { 'walking-index.json': JSON.stringify(doc) };
  const log = files(t, mock);
  const pos = { x: 0, z: 0 };
  await assert.rejects(civicSearch('nearest park', pos, {}), /selection/);
  assert.equal(log.length, 1);
  overrides['0,1,2'] = 'b'.repeat(20);
  mock['walking-index.json'] = JSON.stringify(doc);
  mock['b'.repeat(20) + '.json'] = JSON.stringify([
    ['초과', 1001, 0, 'park'], ['경계', 600, 800, 'park'], ['도심', 510, 0, 'park']
  ]);
  const rows = await civicSearch('nearest park', pos, { chunks: { '1,0': {} }, chunkSize: 500 });
  assert.deepEqual(rows.map(row => row[0]), ['경계']);
});
