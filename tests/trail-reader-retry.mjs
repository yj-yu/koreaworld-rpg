import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createReader } from '../public/trails/reader.js';
import { readIndex } from '../public/trails/data.js';

const data = name => readFileSync(new URL('../public/data/trails/' + name + '.json', import.meta.url), 'utf8');
const { routes } = readIndex(JSON.parse(data('index')));
const route = routes.find(r => r.legs.length > 1 && r.legs[0][5] === r.legs[1][5]);
const raw = data(route.pages[route.legs[0][5]]);

test('a damaged sibling section evicts the page so Retry fetches a fresh copy', async () => {
  const damaged = JSON.parse(raw);
  damaged[1].surface = [];
  let requests = 0;
  const reader = createReader(async () => {
    const body = ++requests === 1 ? JSON.stringify(damaged) : raw;
    return { ok: true, text: async () => body };
  });
  const first = await reader.section(route, 0);
  await assert.rejects(reader.section(route, 1), /Invalid trail data/);
  assert.equal(requests, 1);
  assert.equal((await reader.section(route, 1)).lengthM, route.legs[1][0]);
  assert.deepEqual((await reader.section(route, 0)).points, first.points);
  assert.equal(requests, 2);
  reader.dispose();
});

test('an abort-insensitive fetch cannot start a stale body read', async () => {
  let reads = 0;
  const reader = createReader(async () => ({ ok: true, text: async () => { reads++; return raw; } }));
  const stale = reader.section(route, 0);
  const current = reader.section(route, 1);
  await assert.rejects(stale, /Cancelled/);
  assert.equal((await current).lengthM, route.legs[1][0]);
  assert.equal(reads, 1);
  reader.dispose();
});

test('invalid response headers abort the transfer before consuming its body', async () => {
  for (const ok of [false, true]) {
    let signal;
    const reader = createReader(async (_, init) => {
      signal = init.signal;
      return { ok, headers: { get: () => ok ? '48001' : '10' }, text: () => assert.fail() };
    });
    await assert.rejects(reader.section(route, 0), /Invalid trail page/);
    assert.equal(signal.aborted, true);
  }
});
