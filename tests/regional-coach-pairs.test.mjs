import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { visitLinks, pairs, insertRide } from '../public/app-ext/regional/access/link-pairs.js';
import { linkGuide } from '../public/app-ext/regional/access/link-guide.js';
import { checkRoutes, directory } from '../public/app-ext/regional/access/coach-data.js';

const read = key => readFileSync('public/korea/coach-links/' + key + '.json', 'utf8').replaceAll('\r\n', '\n');
const data = directory(JSON.parse(read('index')));
const graph = JSON.parse(read(data.direct));
const boards = data.pages.flatMap(([, hash]) => JSON.parse(read(hash)));
const place = ([name, x, z]) => [name, '', 'p', x, z];

test('the mobile lookup contains exactly the downstream calls in every board', t => {
  assert.ok(Buffer.byteLength(read(data.direct)) <= 32768);
  assert.equal(createHash('sha256').update(read(data.direct)).digest('hex').slice(0, 20), data.direct);
  assert.equal(graph.links.length, data.places.length);
  const edges = new Set();
  for (const [from, rows] of boards.entries()) {
    const expected = new Set(checkRoutes(data, from, rows).flatMap(row => row[4].map(call => call[0])));
    const actual = [];
    visitLinks(graph.links[from], from, boards.length, to => {
      actual.push(to);
      edges.add(from + ':' + to);
    });
    assert.deepEqual(actual, [...expected].sort((a, b) => a - b));
  }
  const oneWay = [...edges].filter(key => !edges.has(key.split(':').reverse().join(':')));
  t.diagnostic(edges.size + ' directed pairs, ' + oneWay.length + ' without reverse');
  assert.ok(oneWay.length);
});

test('nearby pairs agree with exhaustive endpoint distances including arrival-only stops', t => {
  const distance = (a, b) => Math.hypot(a[1] - b[1], a[2] - b[2]);
  let found = 0;
  for (const [from, a] of data.places.entries()) {
    const b = data.places[boards[from][0]?.[4].at(-1)[0] ?? 0];
    const all = [];
    for (const [i, rows] of boards.entries()) {
      const start = distance(a, data.places[i]);
      if (start > 30000) continue;
      const targets = new Set(rows.flatMap(row => row[4].map(call => call[0])));
      for (const j of targets) {
        const end = distance(b, data.places[j]);
        if (end <= 30000) all.push([start + end, start, i, j]);
      }
    }
    all.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2] || x[3] - y[3]);
    const ranked = pairs(data, graph, place(a), place(b));
    if (ranked.length) found++;
    assert.deepEqual(ranked.map(p => [p.total, p.start, p.from, p.to]), all.slice(0, 8));
  }
  t.diagnostic(found + ' origins with candidates');
});

test('corrupt link pages cannot alias a different route or loop infinitely', () => {
  for (const bytes of [[0], [1], [128, 1], [129], [129, 128], [135, 1]]) {
    assert.throws(() => visitLinks(Buffer.from(bytes).toString('base64'), 0, 614, () => {}));
  }
  const a = place(data.places[0]);
  assert.throws(() => pairs(data, { ...graph, pages: [] }, a, a));
});

test('inserting a ride keeps endpoints, original order and the stop cap', () => {
  const [a, b, c, d, e, f] = data.places.slice(0, 6).map(place);
  assert.deepEqual(insertRide([a, b, e], 1, [c, d]), [a, b, c, d, e]);
  assert.deepEqual(insertRide([a, b, e], 1, [b, d]), [a, b, d, e]);
  assert.deepEqual(insertRide([a, b, e], 1, [b, e]), [a, b, e]);
  assert.throws(() => insertRide([a, b, e, f], 1, [c, d]));
  assert.throws(() => insertRide([a, b, e], 1, [a, d]));
});

test('selecting a leg loads two bounded files, details one, backtracking none', async t => {
  const controller = new AbortController();
  const context = { signal: controller.signal, enN: s => s };
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const key = url.pathname.split('/').pop().split('.')[0];
    calls.push(key);
    return new Response(read(key));
  });
  const stops = ['평창', '강릉'].map(label => place(data.places.find(p => p[0] === label)));
  const run = (action, state) => linkGuide(action, '0', state, context);
  const list = await run('linkleg', { stops });
  assert.deepEqual(calls, ['index', data.direct]);
  assert.equal(list.access.graph, undefined);
  const details = await run('linkpair', list.access);
  assert.match(details.head, /평창 → 강릉/);
  assert.equal((await run('linklist', details.access)).head, list.head);
  assert.equal(calls.length, 3);
  controller.abort();
  await assert.rejects(run('linkleg', { stops }), { name: 'AbortError' });
});
