import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { REGIONS, WALK } from '../public/app-ext/regional/access/local-cells.js';
import { findLocal } from '../public/app-ext/regional/access/local-search.js';
import { findTransfer } from '../public/app-ext/regional/access/local-transfer.js';
import { separation } from '../public/app-ext/regional/access/plan.js';

const pin = (label, x, z = 4000) => [label, '', 'p', x, z];
const context = () => ({ signal: new AbortController().signal });

// All three pins sit in different tiles. The middle point is a search
// centre, not necessarily the interchange used by either service.
for (const [region, start, via, end, lines, interchange] of [
  ['Iksan', pin('강경 터미널', 3352, 156367), pin('이리송학초등학교', -3291, 180794),
    pin('하장곤마을', -8308, 173406), ['222-2', '30'], '시외.고속버스터미널'],
  ['Geoje', pin('다포회관', 145164, 314924), pin('중곡초등학교', 145708, 296458),
    pin('구영선착장', 151553, 281386), ['54-1', '31-1'], '고현버스터미널'],
  ['Jeju', pin('제주국제공항입구', -42478, 450771), pin('푸른열매작은도서관', -30544, 447344),
    pin('스위스마을 입구', -26791, 452121), ['101', '702-2'], '조천환승정류장(조천우체국)']
]) {
  test(region + ' uses a real shared stop away from the middle pin without extra requests', async t => {
    const requests = [];
    t.mock.method(globalThis, 'fetch', async url => {
      requests.push(String(url));
      return new Response(readFileSync(url));
    });
    const left = await findLocal(start, via, context());
    const right = await findLocal(via, end, context());
    const files = new Set(requests);
    assert.ok(left.rides.length && right.rides.length);
    for (const a of left.rides) for (const b of right.rides) {
      assert.ok(a.no === b.no || separation(a.to, b.from) > 200 ||
        !a.counts.some((n, day) => n && b.counts[day]));
    }
    requests.length = 0;
    const { pairs } = await findTransfer(start, via, end, context());
    assert.equal(requests.length, files.size);
    assert.deepEqual(new Set(requests), files);
    assert.ok(pairs.length && pairs.length <= 12);
    const found = pairs.find(p => p.first.no === lines[0] && p.second.no === lines[1]);
    assert.equal(found.gap, 0);
    assert.equal(found.first.to[0], interchange);
    assert.equal(found.second.from[0], interchange);
    for (const { first, second, gap, days } of pairs) {
      assert.equal(first.end, separation(first.to, via));
      assert.equal(second.start, separation(second.from, via));
      assert.equal(first.access, first.start + first.end);
      assert.equal(second.access, second.start + second.end);
      assert.ok(first.end <= WALK && second.start <= WALK);
      assert.ok(gap <= 200 && first.hops > 0 && second.hops > 0);
      assert.deepEqual(days, first.counts.map((n, i) => n > 0 && second.counts[i] > 0));
      assert.ok(days.some(Boolean));
    }
  });
}

const a = pin('A', 3000), b = pin('B', 12000), c = pin('C', 21000);
const grid = { v: 2, grid: REGIONS.map((_, i) => [0, 0, 3, i ? 'AAAAAA' : '______']) };
const stop = x => [x * 10, 40000, 0, 0, String(x)];
const route = (no, turn, parts, sat = false) =>
  [no, no, 4, '', '', turn, 0, [0, 0, sat ? 0 : 2], [0, 0, sat ? 3 : 0], 0, parts];

function fixture(t) {
  const tiles = [
    { s: [stop(3000)], r: [route('1', 0, [[0, 0, 0]])] },
    { s: [stop(11800), stop(12800), stop(12200)], r: [
      route('1', 0, [[1, 0, 0, 1]]), route('2', 0, [[0, 0, 1, 2]])] },
    { s: [stop(21000)], r: [route('2', 0, [[2, 0, 0]])] }
  ];
  t.mock.method(globalThis, 'fetch', async url => {
    const match = /t_(\d)_0\.json$/.exec(String(url));
    return Response.json(match ? tiles[+match[1]] : grid);
  });
  return tiles;
}

test('a fully shared tile expands only when the nearest stops cannot connect', async t => {
  const tile = { s: [1500, 3800, 4800, 4200, 6500].map(stop), r: [
    route('1', 0, [[0, 0, 0, 1, 2]]), route('2', 0, [[0, 0, 2, 3, 4]])] };
  let requests = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    requests++;
    if (String(url).endsWith('/bus-cells.json')) return Response.json(grid);
    assert.match(String(url), /gangwon\/t_0_0\.json$/);
    return Response.json(tile);
  });
  const search = async () => {
    requests = 0;
    const { pairs } = await findTransfer(pin('A', 1500), pin('B', 4000), pin('C', 6500), context());
    assert.equal(requests, 2);
    return pairs.map(({ gap, first, second }) => [gap, first.hops, second.hops]);
  };
  assert.deepEqual(await search(), [[0, 2, 2]]);
  // The nearest pair takes priority even with a zero-gap alternative.
  tile.s[3] = stop(3900);
  assert.deepEqual(await search(), [[100, 1, 1]]);
});

test('alternative calls respect turns, route indices, common days and walking bounds', async t => {
  const tiles = fixture(t);
  const search = async () => (await findTransfer(a, b, c, context())).pairs;
  const [pair] = await search();
  assert.equal(pair.first.hops, 2);
  assert.equal(pair.second.hops, 2);
  assert.deepEqual(pair.days, [true, false, false]);
  for (const i of [0, 1]) {
    const sections = [tiles[1].r[i], tiles[i * 2].r[0]];
    for (const row of sections) row[5] = 1;
    assert.deepEqual(await search(), []);
    for (const row of sections) row[5] = 0;
  }
  tiles[1].s[1] = stop(13201);
  assert.deepEqual(await search(), []);
  tiles[1].s[1] = stop(12800);
  for (const row of [tiles[1].r[1], tiles[2].r[0]]) {
    row[7][2] = 0;
    row[8][2] = 2;
  }
  assert.deepEqual(await search(), []);
});

test('six additional distinct kerbs per service, with truncation reported on overflow', async t => {
  const [, middle] = fixture(t);
  // The interchange at 12800 is farther from the centre than the stops
  // below. Repeat one stop to verify that duplicates do not consume slots.
  middle.s.push(...[11750, 11700, 11650, 11600, 11550, 11500].map(stop));
  const part = middle.r[0][10][0];
  part.push(3, 3, 4, 5, 6, 7);
  const full = await findTransfer(a, b, c, context());
  assert.equal(full.pairs.length, 1);
  assert.equal(full.partial, false);
  part.push(8);
  const limited = await findTransfer(a, b, c, context());
  assert.deepEqual(limited.pairs, []);
  assert.equal(limited.partial, true);
});
