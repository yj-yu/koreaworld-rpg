// Run with node --test tests/civic-nearest-cache.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { TILE } from '../public/lib/civic-kr-core.js';
import { around, held, nearestOf, nearestOfAny, setSource } from '../public/lib/civic-kr.js';

function setup(data, read = key => data[key]) {
  const calls = [];
  setSource(async name => {
    if (name === 'index.json') return { tiles: data };
    const key = name.slice(2, -5);
    calls.push(key);
    return read(key);
  });
  return calls;
}

test('a local hit excludes a neighbour for nearest only, including negative tiles', async () => {
  const calls = setup({
    '-1_-1': { school: [15900, 8000] },
    '0_-1': { school: [5, 8000] }
  });
  await around(-111, -8000, 1);
  const hit = await nearestOf('school', -111, -8000, 5000);
  assert.deepEqual(hit, { x: -100, z: -8000, d: 11 });
  assert.deepEqual(calls, ['-1_-1']);
  assert.equal((await around(-111, -8000, 5000)).length, 2);
  assert.deepEqual(calls, ['-1_-1', '0_-1']);
  assert.equal((await nearestOf('school', -1, -8000, 1000)).x, 5);
});

test('equality at a seam preserves the later tile and the first requested kind', async () => {
  setup({ '0_0': { school: [15900, 500] }, '1_0': { school: [0, 500], library: [0, 500] } });
  await around(15950, 500, 0);
  assert.deepEqual(await nearestOf('school', 15950, 500, 50), { x: TILE, z: 500, d: 50 });
  const hit = await nearestOfAny(['library', 'school'], 15950, 500, 50);
  assert.deepEqual(hit, { x: TILE, z: 500, d: 50, kind: 'library' });
  assert.equal(await nearestOf('school', 15950, 500, 49), null);
});

test('cold border lookups begin together and share pending reads', async () => {
  const data = { '0_0': { school: [15900, 500] }, '1_0': { school: [0, 500] } };
  const pending = new Map();
  const calls = setup(data, key => new Promise(resolve => pending.set(key, resolve)));
  const a = nearestOf('school', 15950, 500, 200);
  const b = nearestOf('school', 15990, 500, 200);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(calls, ['0_0', '1_0']);
  pending.get('1_0')(data['1_0']);
  pending.get('0_0')(data['0_0']);
  assert.equal((await a).x, TILE);
  assert.equal((await b).d, 10);
});

test('a late success cannot replace a newer tile after eviction', async () => {
  const data = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + '_0', { school: [90, 100] }]));
  let finish, first = true;
  setup(data, key => {
    if (!first) return data[key];
    first = false;
    return new Promise(resolve => { finish = resolve; });
  });
  const past = nearestOf('school', 100, 100, 40);
  for (let i = 1; i < 10; i++) await around(i * TILE + 100, 100, 5);
  assert.equal(held().length, 9);
  assert.ok(!held().includes('0_0'));
  assert.equal((await nearestOf('school', 100, 100, 40)).d, 10);
  finish({ school: [70, 100] });
  assert.equal((await past).d, 30);
  assert.equal((await nearestOf('school', 100, 100, 40)).d, 10);
  assert.equal(held().length, 9);
});
