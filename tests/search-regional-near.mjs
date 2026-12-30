// Exercise real building packs, overflow signs and shelters without a renderer.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { createNear, categoryMatch, queryCategory } from '../public/app-ext/search-near.js';

const file = p => new URL('../public/' + p, import.meta.url);
const json = p => JSON.parse(readFileSync(file(p)));
const manifest = json('chunks/manifest.json');
const { lat, lon, kx, kz } = manifest.origin;
const requests = [];
globalThis.fetch = async url => {
  const path = String(url).split('?')[0];
  requests.push(path);
  if (!existsSync(file(path))) return new Response(null, { status: 404 });
  return new Response(readFileSync(file(path)));
};
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const pos = {};
const near = createNear({ manifest, pos, streamer: { korea: kr }, fetchJson: p => {
  requests.push(p);
  return json(p);
} });
// An uncached remote cell must never trigger a building or overflow request.
const cold = requests.length;
assert.deepEqual(await kr.searchShops(409, 433, queryCategory('민박')), []);
assert.equal(requests.length, cold);
for (const [city, a, o] of [
  ['Busan', 35.1578, 129.0592], ['Daegu', 35.869, 128.596],
  ['Gwangju', 35.148, 126.916], ['Daejeon', 36.35, 127.385],
  ['Jeju', 33.499, 126.53], ['Gangneung', 37.754, 128.898],
  ['Jeonju', 35.82, 127.148], ['Mokpo', 34.791, 126.386],
]) {
  pos.x = (o - lon) * kx;
  pos.z = (lat - a) * kz;
  requests.length = 0;
  await near.ensure('cafe');
  assert.ok(!requests.some(p => p.includes('bs_') || p.includes('bus-stops') || p.includes('korea/r_')));
  const local = near.rows.filter(r => r[2] === 'b');
  assert.ok(local.length, city);
  for (const [, , , x, z] of local)
    assert.ok(Math.abs(pos.x - x) <= 1010 && Math.abs(pos.z - z) <= 1010, city);
  const before = requests.length;
  const tx = Math.floor(pos.x / 500), tz = Math.floor(pos.z / 500);
  for (const name of ['민박', '카센터', '농기계', '방앗간', '주유소', '동물병원']) {
    const cat = queryCategory(name);
    const hits = await kr.searchShops(tx, tz, cat);
    const full = await kr.searchShops(tx, tz);
    assert.deepEqual(hits, full.filter(r => r[3] === cat.shop || r[3] === cat.alternate));
  }
  assert.equal(requests.length, before, 'warm packed signs need no more requests');
  const coffee = local.filter(r => categoryMatch(queryCategory('카페'), r));
  assert.ok(coffee.length, city);
  assert.deepEqual(local.filter(r => categoryMatch(queryCategory('coffee'), r)), coffee);
  const cached = near.rows;
  await near.ensure('bus stop');
  assert.strictEqual(near.rows, cached, 'typing a stop query reuses the shop neighbourhood');
  const stops = near.stops.filter(r => Math.hypot(r[3] - pos.x, r[4] - pos.z) <= 1500);
  assert.ok(stops.length, city);
  assert.ok(stops.every(r => categoryMatch(queryCategory('근처 버스 정류장'), r)));
  assert.ok(requests.filter(p => p.includes('bs_')).length <= 4);
  console.log(city, local.length, 'signs,', coffee.length, 'cafes,', stops.length, 'stops');
}

// A late A response must not overwrite B, even after moving back to A.
let release, calls = 0;
const place = { x: 0, z: 0 };
const search = createNear({ pos: place, fetchJson: () => [], streamer: { korea: {
  searchShops(x, z) {
    if (x || z) return [];
    if (++calls === 1) return new Promise(done => { release = done; });
    if (calls === 2) return null;
    return [[10, 15, 0, 2, '약국']];
  }
} } });
const pending = search.ensure('pharmacy');
assert.equal(search.ensure('약국'), pending);
await Promise.resolve();
place.x = -3000;
await search.ensure('약국');
place.x = 0;
await search.ensure('약국');
assert.equal(search.rows.length, 0);
await search.ensure('약국');
release([[0, 0, 0, 1, 'old']]);
await pending;
assert.deepEqual(search.rows.map(r => r[0]), ['약국']);
assert.equal(search.platformQuery('bus stop 09239'), '09239');
assert.equal(search.platformQuery('윗반송역 정류장'), '윗반송역');
assert.equal(search.platformQuery('train station'), null);
console.log('[PASS] regional sign and platform search');

// An in-flight sign read survives switching query types in the same cell.
// Losing a platform request must not cause nine more sign decodes.
{
  let resolve, reads = 0, boards = 0;
  const pending = new Promise(done => { resolve = done; });
  const near = createNear({
    pos: { x: 10, z: 20 },
    fetchJson(path) {
      if (path.includes('bus-stops')) return { k: [0, 0] };
      if (path.includes('bs_')) return ++boards === 1 ? null : [[100, 200, 0, 1, '읍내', '01234', '7']];
      return [];
    },
    streamer: { korea: { searchShops(x, z) {
      reads++;
      return x || z ? [] : pending;
    } } }
  });
  const typing = near.ensure('bus');
  const bus = near.ensure('bus stop');
  resolve([[5, 6, 0, 1, '읍내상회']]);
  assert.deepEqual(await typing, [], 'superseded query cannot publish');
  const result = await bus;
  assert.equal(result[0][0], '읍내상회');
  assert.equal(near.stops.length, 0);
  assert.strictEqual(await near.ensure('버스 정류장'), result);
  assert.equal(near.stops[0][0], '읍내');
  assert.strictEqual(await near.ensure('마트'), result);
  assert.equal(near.stops.length, 0);
  assert.equal(reads, 9);
  assert.equal(boards, 2);
}

// A rural search goes beyond the normal nine cells only for missing trades.
{
  const pos = { x: -1, z: 5 };
  const visits = [];
  let unavailable = true;
  const region = {
    searchShops(i, j) {
      visits.push([i, j]);
      if (j !== 0) return [];
      if (i === -1) return [[-3, 2, 0, 0, '카페']];
      if (i === 1 && unavailable) { unavailable = false; return null; }
      if (i === 1) return [[501, 5, 0, 2, '동쪽약국']];
      if (i === -6) return [[-2999, 5, 0, 2, '서쪽약국']];
      if (i === -7) return [[-3001, 5, 0, 2, '경계약국'], [-3002, 5, 0, 2, '먼약국']];
      return [];
    },
  };
  const nearby = createNear({ manifest: { origin: {}, chunkSize: 500 }, pos,
    streamer: { korea: region }, fetchJson: async () => [] });
  const names = list => list.map(r => r[0]);
  assert.deepEqual(names(await nearby.ensure('coffee')), ['카페']);
  assert.deepEqual(names(await nearby.ensure('동쪽약국')), ['카페']);
  assert.equal(visits.length, 9, 'no expansion on a local hit or a proper name');
  assert.deepEqual(names(await nearby.ensure('nearest pharmacy')), ['카페', '서쪽약국', '경계약국']);
  assert.ok(visits.length <= 169);
  const ready = nearby.ensure('근처 약국');
  assert.equal(ready, nearby.ensure('pharmacy'));
  assert.deepEqual(names(await ready), ['카페', '동쪽약국', '서쪽약국', '경계약국']);
  assert.deepEqual(names(await nearby.ensure('coffee')), ['카페'], 'no leaking remote pins');
  assert.equal(visits.filter(([i, j]) => i === -1 && j === 0).length, 1);
}

// Even a dense overflow pack should yield the same stable nearest 14 as a
// complete sort. Rejected trades and invalid coordinates never take a slot.
{
  const pos = { x: 250, z: 250 };
  const signs = Array.from({ length: 300 }, (_, i) =>
    [1499 - Math.floor(i / 3), 250, 0, 2, '마을약국' + i]);
  const expected = signs.slice().sort((a, b) => a[0] - b[0]).slice(0, 14);
  const source = [...signs, [1000, 250, 0, 1, '약국상회'], [1001, 250, 0, 2, '의원'],
    [NaN, 250, 0, 2, '약국'], [1002, Infinity, 0, 2, '약국']];
  const nearby = createNear({ manifest: { origin: {} }, pos, fetchJson: () => [],
    streamer: { korea: { searchShops: (i, j) => i === 2 && !j ? source : [] } } });
  const rows = await nearby.ensure('약국');
  assert.deepEqual(rows.map(row => row[0]), expected.map(sign => sign[4]));
  assert.ok(rows.every(row => categoryMatch(queryCategory('pharmacy'), row)));
  assert.equal(source[0][0], 1499, 'the shared tile stays in its original order');
}

// Movement while reading the first nine cells must not mix the previous
// tile bounds with the next position. The next search takes a new snapshot.
{
  const pos = { x: 0, z: 0 };
  const nearby = createNear({ manifest: { origin: {} }, pos, fetchJson: () => [],
    streamer: { korea: { searchShops(i, j) {
      if (j !== 0) return [];
      if (i === -6) return [[-3000, 0, 0, 2, '서쪽약국']];
      if (i === 6) return [[3001, 0, 0, 2, '동쪽약국']];
      return [];
    } } } });
  const pending = nearby.ensure('약국');
  pos.x = 2;
  assert.deepEqual((await pending).map(row => row[0]), ['서쪽약국']);
  assert.deepEqual((await nearby.ensure('약국')).map(row => row[0]), ['동쪽약국']);
}

// A new position or query stops a scan after the current batch.
{
  let unlock, count = 0;
  const busy = new Promise(resolve => { unlock = resolve; });
  const pos = { x: 100, z: 100 };
  let started;
  const firstBatch = new Promise(resolve => { started = resolve; });
  const nearby = createNear({ manifest: { origin: {} }, pos, fetchJson: () => [],
    streamer: { korea: { searchShops(i, j) {
      if (Math.abs(i) <= 1 && Math.abs(j) <= 1) return [];
      count++;
      started();
      return busy;
    } } } });
  const old = nearby.ensure('pharmacy');
  await firstBatch;
  await nearby.ensure('city hall');
  unlock([[1100, 200, 0, 2, '약국']]);
  assert.deepEqual(await old, []);
  assert.deepEqual(nearby.rows, []);
  assert.ok(count <= 8);
}
console.log('[PASS] rural trade search radius, bounded batches, retry and query changes');
