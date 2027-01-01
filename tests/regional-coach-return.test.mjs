import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { coachOptions } from '../public/app-ext/regional/access/link-pairs.js';

const pin = ([name, x, z]) => [name, '', 'p', x, z];

test('Wonju to Munmak does not fill the transfer list with returns to Wonju', () => {
  const read = key => JSON.parse(readFileSync(new URL(
    '../public/korea/coach-links/' + key + '.json', import.meta.url), 'utf8'));
  const data = read('index'), graph = read(data.direct);
  const stop = name => pin(data.places.find(p => p[0] === name));
  const a = stop('원주고속버스터미널'), b = stop('문막');
  const { results, changes } = coachOptions(data, graph, a, b);
  assert.ok(results.some(r => data.places[r.to][0] === b[0]));
  assert.ok(changes.length);
  for (const { from, to } of changes) {
    assert.notEqual(to, from);
    assert.notEqual(to, data.twins[from]);
  }
});

test('only the departure pair is excluded, including when changing boards', () => {
  // Both boards can reach the interchange. Its other board has the
  // onward service. A third stop with the same name is independent.
  const places = [['A', 0, 0, 1], ['A', 0, 0, 1], ['B', 50000, 0, 1],
    ['B', 50000, 0, 1], ['A', 9000, 0, 0], ['C', 12000, 0, 0]];
  const pages = [], twins = { 0: 1, 1: 0, 2: 3, 3: 2 };
  const links = [[2, 5], [2], [0], [0, 1, 4, 5], [], []].map(ids =>
    btoa(String.fromCharCode(...ids.map((id, i) => id - (ids[i - 1] ?? -1)))));
  const { results, changes } = coachOptions({ places, pages, twins },
    { v: 1, pages, links }, pin(places[0]), pin(places[4]));
  assert.deepEqual(results.map(r => [r.from, r.to]), [[0, 5]]);
  assert.deepEqual(changes.map(r => [r.from, r.via, r.boardAt, r.to]),
    [[0, 2, 3, 4], [1, 2, 3, 4], [1, 2, 3, 5]]);
});
