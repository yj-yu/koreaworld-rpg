import assert from 'node:assert/strict';
import test from 'node:test';
import { batch, turn } from '../public/app-ext/regional/district/directory.js';
import { lookup } from '../public/app-ext/regional/lookup.js';

function directory(groups) {
  const table = groups.map((_, page) => [0, 0, 100, 0, page]);
  const leaves = groups.map((values, page) => [
    ['다른 군', 80, 0, 'bus', 2],
    ...values.map((x, i) => [page + ':' + i, x, 0, 'bus', page % 2 ? 3 : 1]),
  ]);
  const entries = leaves.flat().filter(row => row[4] !== 2);
  const expected = entries.sort((a, b) => a[1] - b[1]).map(row => row[0]);
  const options = { kind: 'bus', area: new Set([1, 3]), query: '', signal: new AbortController().signal };
  const index = { sources: { bus: 'stops' } };
  const reads = [];
  const io = {
    lookup,
    loadPage: async page => {
      reads.push(page);
      // No identity survives a page turn, including reverse navigation.
      return structuredClone(leaves[page]);
    },
  };
  let previous;
  async function show(action) {
    const pager = turn('district:' + action, previous, { x: 0, z: 0 });
    reads.length = 0;
    const result = await batch(index, table, entries.length, pager, options, io);
    assert.equal(result.count, reads.length);
    assert.ok(result.count <= 3);
    const start = pager.current.start;
    assert.deepEqual(result.rows.map(row => row[0]), expected.slice(start, start + 14));
    if (pager.next) {
      assert.ok(Object.values(pager.next).every(Number.isFinite));
      assert.ok(pager.next.ties >= 0);
    }
    previous = { pager };
    return !!pager.next;
  }
  return { show, reads, expected };
}

test('shared bus stop coordinates do not force rereading completed leaves', async () => {
  const { show, reads } = directory([Array(18).fill(5), Array(24).fill(5), Array(43).fill(5)]);
  await show('0:1:bus');
  await show('next');
  assert.deepEqual(reads, [0, 1, 2]);
  await show('next');
  assert.deepEqual(reads, [1, 2]);
  await show('next');
  assert.deepEqual(reads, [2]);
  await show('prev');
  assert.deepEqual(reads, [1, 2]);
  await show('prev');
  assert.deepEqual(reads, [0, 1, 2]);
  for (let i = 0; i < 5; i++) assert.equal(await show('next'), i < 4);
});

test('only remove ties from exhausted leaves, even when a nearer leaf has later stops', async () => {
  const { show, reads } = directory([
    [...Array(8).fill(3), 100],
    Array(14).fill(3),
    [...Array(6).fill(1), ...Array(31).fill(3), 60],
  ]);
  await show('0:1:bus');
  await show('next');
  await show('next');
  assert.deepEqual(reads, [0, 2]);
  await show('next');
  assert.equal(await show('next'), false);
});

test('a fully spent first leaf is removed even when it contributes no more rows', async () => {
  const { show, reads } = directory([Array(14).fill(1), Array(30).fill(1)]);
  await show('0:1:bus');
  await show('next');
  await show('next');
  assert.deepEqual(reads, [1]);
  assert.equal(await show('next'), false);
});
