import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { directory, nearbyStops, checkRoutes, choices, loadBoard, ride } from '../public/app-ext/regional/access/coach-data.js';
import { orderedCalls } from '../scripts/coach-guide/calls.mjs';

const read = path => readFileSync(new URL('../public/' + path + '.json', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const page = key => read('korea/coach-links/' + key);
const data = directory(JSON.parse(page('index')));
const source = JSON.parse(read('bus/coach/index'));
const anchor = ['평창버스터미널', '버스 정류장', 'p', 124867, 22188];
const key = (from, x, z, type, no, rest) => JSON.stringify([from, x, z, type, no, rest]);

test('all boarding kerbs and subsequent calls agree with the tiled paths', t => {
  // Build expected suffixes from point offsets without assuming routes
  // are bidirectional or that both directions use the directory pin.
  const runs = new Map();
  for (const tile of source.t) {
    const { s, w } = JSON.parse(read('bus/coach/t_' + tile));
    for (const [points, users] of w) points.forEach((point, j) => {
      const [x, z, , , id] = s[point];
      if (id === undefined) return;
      for (let i = 0; i < users.length; i += 3) {
        const route = users[i];
        if (!runs.has(route)) runs.set(route, new Map());
        runs.get(route).set(users[i + 1] + j, [id, Math.round(x / 10), Math.round(z / 10)]);
      }
    });
  }
  const expected = new Map();
  for (const [route, calls] of runs) {
    const [no, type, , mask] = source.r[route >> 1];
    const path = [...calls.keys()].sort((a, b) => a - b).map(i => calls.get(i));
    while (path.length > 1) {
      const [from, x, z] = path.shift();
      const k = key(from, x, z, type, no, path);
      expected.set(k, Math.min(expected.get(k) ?? 1, mask & 1));
    }
  }
  assert.deepEqual(data.places.map(p => p.slice(0, 3)), source.s);
  let start = 0, options = 0, moved = 0, pairs = 0;
  for (const [first, hash] of data.pages) {
    assert.equal(first, start);
    const text = page(hash);
    assert.ok(Buffer.byteLength(text) <= 32768);
    assert.equal(createHash('sha256').update(text).digest('hex').slice(0, 20), hash);
    for (const rows of JSON.parse(text)) {
      const id = start++;
      checkRoutes(data, id, rows);
      for (const [type, no, x, z, rest, est] of rows) {
        const k = key(id, x, z, type, no, rest);
        assert.equal(expected.get(k), est);
        expected.delete(k);
      }
      const targets = choices(data, rows);
      pairs += new Set(targets.map(t => t.id)).size;
      options += targets.length;
      for (const item of targets) {
        const [, a, b] = ride([['출발지', '', 'p', 0, 0]], data, id, item);
        assert.deepEqual(a.slice(3), item.row.slice(2, 4));
        assert.deepEqual(b.slice(3), item.row[4][item.at].slice(1));
        if (a[3] !== data.places[id][1] || a[4] !== data.places[id][2]) moved++;
      }
    }
  }
  assert.equal(start, source.s.length);
  assert.equal(expected.size, 0);
  t.diagnostic(JSON.stringify({ directions: runs.size, options, pairs, moved }));
});

test('only directions present on the road count, including one-way services', () => {
  const index = { r: [['1', 9, [0, 1], 0]] };
  const tile = { s: [[1, 1, 0, 0, 0], [4, 4], [100, 120, 0, 0, 1]], w: [[[2], [0, 2, 0]], [[0, 1], [0, 0, 0]]] };
  const runs = orderedCalls(index, [tile]);
  assert.deepEqual(runs.map(r => r.calls), [[[0, 0, 0], [1, 10, 12]]]);
  assert.throws(() => orderedCalls(index, [{ ...tile, w: tile.w.slice(1) }]));
});

test('stop lists reject stale or unsafe content and exclude arrival-only points', () => {
  const tiny = { v: 1, places: [['A', 0, 0, 1], ['B', 0, 100, 0]], pages: [[0, 'a'.repeat(20)]] };
  assert.throws(() => directory({ ...tiny, pages: [[0, '../map']] }));
  assert.throws(() => directory({ ...tiny, places: [['<b>', 0, 0, 1]] }));
  const stop = ['A', '', 'p', 0, 30000];
  assert.deepEqual(nearbyStops(tiny, stop), [{ id: 0, d: 30000 }]);
  for (const row of [[9, '<b>', 0, 0, [[1, 0, 100]], 0], [9, '', 51, 0, [[1, 0, 100]], 0],
    [9, '', 0, 0, [[2, 0, 100]], 1], [9, '', 0, 0, [[1, 0, 200]], 0]]) {
    assert.throws(() => checkRoutes(tiny, 0, [row]));
  }
});

test('coach boards at both edges of every page work without Array.findLast', async t => {
  const pages = data.pages.slice();
  pages.findLast = undefined;
  const legacy = { ...data, pages };
  const context = { signal: new AbortController().signal, assetUrl: path => path };
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  for (const [first, hash] of pages) {
    const text = page(hash);
    const boards = JSON.parse(text);
    globalThis.fetch = async url => {
      assert.equal(url, 'korea/coach-links/' + hash + '.json');
      return new Response(text);
    };
    for (const offset of [0, boards.length - 1]) {
      assert.deepEqual(await loadBoard(legacy, first + offset, context), boards[offset]);
    }
  }
});

test('one bounded board request via the configured asset host, with cancellation', async t => {
  const id = nearbyStops(data, anchor)[0].id;
  assert.equal(data.places[id][0], '평창');
  const controller = new AbortController();
  const context = { signal: controller.signal, assetUrl: f => 'https://assets.test/' + f };
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  let calls = 0;
  globalThis.fetch = async (url, { signal }) => {
    calls++;
    assert.equal(signal, context.signal);
    assert.match(url, /^https:\/\/assets\.test\/korea\/coach-links\/[a-f0-9]{20}\.json$/);
    return new Response(page(url.split('/').at(-1).slice(0, -5)));
  };
  const list = choices(data, await loadBoard(data, id, context));
  const place = list.find(q => data.places[q.id][0] === '영월');
  const stops = ride([anchor], data, id, place);
  assert.deepEqual(stops.map(r => r[0]), ['평창버스터미널', '평창', '영월']);
  assert.deepEqual(ride([stops[1]], data, id, place), stops.slice(1));
  assert.throws(() => ride([stops[2], anchor], data, id, place));
  controller.abort();
  await assert.rejects(loadBoard(data, id, context), { name: 'AbortError' });
  assert.equal(calls, 1);
});

test('same-name rest areas use opposite labels and reject unknown compass ordinals', () => {
  const pair = data.places.filter(p => p[0] === '정안휴게소').sort((a, b) => a[2] - b[2]);
  assert.deepEqual(pair.map(p => p[4]), [0, 4]);
  assert.throws(() => directory({ ...data, places: data.places.map(p => [...p.slice(0, 4), 8]) }));
});
