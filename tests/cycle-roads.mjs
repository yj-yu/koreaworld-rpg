import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { test } from 'node:test';
import { areas } from '../public/journey/trails/cycle-roads/areas.js';
import { decode, matches, fetchRoads } from '../public/journey/trails/cycle-roads/catalog.js';
import { select } from '../scripts/cycle-roads/review.mjs';

test('one bounded, independently usable pack per district with distinct endpoint pairs', () => {
  const names = new Set(), pairs = new Set();
  let counties = 0;
  for (const area of areas) {
    const [name, x, z, count, url] = area;
    assert.ok(!name.startsWith('서울') && !names.has(name));
    names.add(name);
    const bytes = readFileSync(url);
    assert.ok(bytes.length <= 26000 && gzipSync(bytes).length <= 8000);
    const rows = decode(JSON.parse(bytes), area);
    assert.equal(new Set(rows.map(r => r.name)).size, count);
    for (const r of rows) assert.ok((name + ' / ' + r.name + ' / Both endpoints visited').length <= 100);
    if (name.endsWith('군')) counties += count;
    const average = key => Math.round(rows.reduce((sum, r) => sum + r.start[key] + r.end[key], 0) / (count * 2));
    assert.equal(x, average('x'));
    assert.equal(z, average('z'));
    for (const r of rows) {
      const pair = [r.start, r.end].map(p => p.x + ',' + p.z).sort().join('/');
      assert.ok(!pairs.has(pair), pair);
      pairs.add(pair);
      assert.ok(r.day >= '2023-01-01');
    }
  }
  assert.ok(names.size >= 90 && pairs.size >= 2800 && counties >= 430);
});

test('geography rejects cross-boundary, flooded, unknown and implausible segments', () => {
  const geo = { names: { 1: '강원 정선군' }, at: () => 1 };
  const row = ['강원특별자치도', '정선군', '길', 37350000, 128660000, 37350000, 128670000, 1100, '', '2024-06-01'];
  const dry = () => [1];
  const update = (at, val) => row.with(at, val);
  for (const bad of [update(1, '평창군'), update(0, '경기도'), update(6, row[4]), update(7, 300), update(7, 8000)]) {
    assert.deepEqual(select([bad], geo, dry), []);
  }
  let district = 0;
  assert.deepEqual(select([row], { ...geo, at: () => ++district }, dry), []);
  for (const mask of [13, 255]) {
    let calls = 0;
    assert.deepEqual(select([row], geo, () => ++calls === 2 ? [1, mask] : [1]), []);
  }
  const newer = update(9, '2025-04-01').with(4, row[6]).with(6, row[4]);
  const kept = select([row, newer, row], geo, dry);
  assert.equal(kept.length, 1);
  assert.equal(kept[0].day, newer[9]);
});

const district = ['테스트', 0, 0, 1, new URL('https://example.invalid/0.json')];
const sample = ['강변 길', 0, 0, 2000, 0, 2000, 1, '2025-01-10'];
const page = { v: 1, area: district[0], rows: [sample] };

test('reject stale versions, impossible dates, bad coordinates, incorrect counts and unsafe labels', () => {
  for (const patch of [{ v: 2 }, { area: '다른 곳' }, { rows: [] }, { rows: [sample, sample] }]) {
    assert.throws(() => decode({ ...page, ...patch }, district));
  }
  for (const [index, value] of [[0, '<길>'], [0, 'a\nb'], [1, 0.1], [2, -200000], [3, 200],
    [4, null], [5, 8001], [6, 5], [7, '2025-02-29']]) {
    assert.throws(() => decode({ ...page, rows: [sample.with(index, value)] }, district));
  }
});

test('district reads enforce both announced and actual byte ceilings, including cancellation', async t => {
  const abort = new AbortController();
  let reply;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, district[4]);
    assert.equal(init.signal, abort.signal);
    return reply;
  });
  const read = () => fetchRoads(district, abort.signal);
  for (reply of [new Response(null, { status: 404 }), new Response('x', { headers: { 'content-length': 26001 } }),
    new Response(new Uint8Array(26001)), new Response(Uint8Array.of(255)), new Response('{')]) {
    await assert.rejects(read());
  }
  reply = Response.json(page);
  assert.deepEqual(await read(), decode(page, district));
  reply = Response.json(page);
  abort.abort();
  await assert.rejects(read(), { name: 'AbortError' });
});

test('nearest endpoint wins, including the far end and ties, with combined type, length and translated search', () => {
  const [a] = decode(page, district);
  const b = { ...a, length: 2010, type: 2, name: '언덕' };
  const c = { ...a, start: { x: 2001, z: 0 }, end: { x: 3500, z: 0 }, name: '산길' };
  const search = filter => matches([b, a, c], { x: 2001, z: 0 }, filter, s => s === a.name ? 'River Road' : s)
    .map(hit => hit.road.name);
  assert.deepEqual(search({}), ['산길', '강변 길', '언덕']);
  assert.deepEqual(search({ short: true, query: '길' }), ['산길', '강변 길']);
  assert.deepEqual(search({ type: 1, query: 'rIVERr' }), ['강변 길']);
  assert.deepEqual(search({ type: 2, short: true }), []);
});
