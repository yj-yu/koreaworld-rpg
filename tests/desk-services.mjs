import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { test } from 'node:test';
import { packServices } from '../scripts/journey/desk-services.mjs';
import { validate } from '../public/journey/regional-pass/desks/register.js';
import { rank, filter } from '../public/journey/regional-pass/desks/search.js';
import { attach, results, loadServices } from '../public/journey/regional-pass/desks/services.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const register = read('public/data/regional-desks.json');
const data = validate(JSON.parse(register));
const { services, ...primary } = data;
const payload = read('public/data/desk-services.json'), extra = JSON.parse(payload);
const map = attach(data, extra);
const stops = [['시작', 'Origin', 36.55, 126.52], ['강원', 'Gangwon', 37.68, 128.2]];
const ranked = rank(data, stops, 0);
const identity = text => text;

test('rebuild a bounded extension keyed to an exact survey edition', () => {
  const snapshot = JSON.parse(read('data/places/desk-services.json'));
  assert.deepEqual(packServices(primary, snapshot), { revision: services, body: payload });
  assert.equal(map.size, 399);
  const districts = new Set([...map.keys()].map(row => data.districts[row[0]]));
  assert.equal(districts.size, 147);
  assert.equal([...districts].filter(d => d.endsWith('군')).length, 52);
  assert.equal([...map.keys()].filter(row => data.districts[row[0]].endsWith('군')).length, 136);
  assert.equal(extra.items.filter(([, , mask]) => mask).length, 116);
  assert.equal(extra.items.filter(([, , mask]) => mask & 1).length, 24);
  const original = JSON.stringify(primary) + '\n';
  assert(Buffer.byteLength(register) - Buffer.byteLength(original) <= 40);
  assert(gzipSync(register).length - gzipSync(original).length < 80);
  assert.throws(() => packServices(primary, { ...snapshot, license: '' }));
  snapshot.rows[0][1]++;
  assert.throws(() => packServices(primary, snapshot));
});

test('preserve every existing name and district result in route order', () => {
  for (const row of data.rows) {
    const district = data.districts[row[0]];
    for (const query of [row[1], district, district + ' ' + row[1]]) {
      assert.deepEqual(results(data, ranked, { query }, identity, map), filter(data, ranked, { query }, identity));
    }
  }
  for (const selected of [-1, 0, 1]) {
    for (const hit of rank(data, stops, selected)) {
      assert.equal(hit.lat, hit.row[2] / 1e6);
      assert.equal(hit.lon, hit.row[3] / 1e6);
    }
  }
});

test('resolve previously missing roads and require an explicit service flag', () => {
  let added = 0;
  for (const [row, [, address]] of map) {
    if (!address) continue;
    assert.equal(filter(data, ranked, { query: address }, identity).length, 0);
    assert(results(data, ranked, { query: address }, identity, map).some(hit => hit.row === row));
    added++;
  }
  assert.equal(added, 367);
  for (let bit = 0; bit < 16; bit++) {
    const service = 1 << bit;
    assert.deepEqual(results(data, ranked, { service }, identity, map),
      ranked.filter(hit => map.get(hit.row)?.[2] & service));
  }
  // Conflicting jurisdictions, shared buildings and same-day counters and old data.
  for (const i of [18, 429, 21, 22, 189, 346, 259, 459, 410, 411, 51, 360, 399, 335, 452]) assert(!map.has(data.rows[i]));
  assert.equal(results(data, ranked, { query: '남당항로213번길 11' }, identity, map).length, 0);
  const search = { query: '남당항로213번길 1-1', service: 1 };
  assert.equal(results(data, ranked, search, identity, map)[0].row, data.rows[97]);
  assert.equal(results(data, ranked, { ...search, service: 8 }, identity, map).length, 0);
});

test('reject mismatched editions, repeated references, unknown flags and oversized downloads', async () => {
  for (const items of [[[2, '', 0]], [[97, '<img>', 2]], [[97, '', 65536]], [extra.items[0], extra.items[0]]]) {
    assert.throws(() => attach(data, { revision: services, items }));
  }
  assert.throws(() => attach(data, { ...extra, revision: 'invalid' }));
  const old = globalThis.fetch;
  try {
    for (const res of [new Response('bad', { status: 404 }), new Response('x'.repeat(16385)),
      new Response('x', { headers: { 'content-length': '16385' } })]) {
      globalThis.fetch = async () => res;
      await assert.rejects(loadServices(data, new AbortController().signal));
    }
  } finally {
    globalThis.fetch = old;
  }
});
