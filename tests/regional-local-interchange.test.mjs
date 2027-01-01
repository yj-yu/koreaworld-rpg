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

test('a shared tile can bridge a missing transfer but does not lengthen an existing ride', async t => {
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
  // The zero-gap alternative adds two hops to an existing connection.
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


test('Gimje and Gunsan services share Daecheong-ri without extra hops or tile requests', async t => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async url => {
    requests.push(String(url).split('/public/').at(-1));
    return new Response(readFileSync(url));
  });
  const start = pin('자동차엑스포', -11599, 186876);
  const via = pin('대신', -10446, 185609);
  const end = pin('궁둥', -11073, 184298);
  const { pairs, partial } = await findTransfer(start, via, end, context());
  assert.deepEqual(requests, [
    'app-ext/regional/bus-cells.json', 'bus/jeolla/t_-2_23.json', 'bus/jeolla/t_-2_22.json'
  ]);
  assert.equal(partial, false);
  assert.equal(pairs.length, 5);
  const [{ first, second, gap, days }, express, ordinary, other, last] = pairs;
  for (const pair of [express, ordinary]) {
    assert.equal(pair.first.no, '23');
    assert.equal(pair.first.to[0], '척산');
    assert.deepEqual(pair.first.to, pair.second.from);
    assert.deepEqual(pair.days, [true, true, true]);
    assert.deepEqual([pair.first.hops, pair.second.hops, pair.gap], [15, 1, 0]);
  }
  assert.deepEqual([express.second.no, ordinary.second.no], ['18-1', '18']);
  assert.deepEqual([last.first.no, last.second.no], ['13(하행)', '대청리 방면']);
  assert.deepEqual([first.no, second.no], ['23', '대청리 방면']);
  assert.deepEqual([first.start, gap, second.end], [0, 0, 0]);
  assert.deepEqual(first.to, second.from);
  assert.deepEqual([first.to[0], first.to[3], first.to[4]], ['대청리', -10669, 185842]);
  assert.equal(first.end, separation(first.to, via));
  assert.equal(first.access, first.end);
  assert.equal(second.access, second.start);
  assert.equal(second.start, first.end);
  // The first route calls here at 50 and 58 outbound. The second
  // route starts its return at 46. Do not count a ride across its turn.
  assert.deepEqual([first.hops, second.hops], [3, 5]);
  assert.deepEqual([first.estimate, second.estimate], [1, 7]);
  assert.deepEqual([first.counts, second.counts], [[5, 5, 5], [10, 10, 10]]);
  assert.deepEqual(days, [true, true, true]);
  assert.equal(other.first.no, '13(하행)');
  assert.ok(other.first.start > 160);
  assert.equal(other.second.from[0], '대신');
});

test('walking to or from a bus does not rule out a shared transfer stop', async t => {
  const tiles = fixture(t);
  tiles[1].s[2] = stop(11900);
  tiles[1].r[0][10] = [[1, 0, 1, 0]];
  for (const [start, end] of [[80, 0], [0, 130], [80, 130]]) {
    const result = await findTransfer(pin('A', 3000 - start), b, pin('C', 21000 + end), context());
    const [{ first, second, gap }] = result.pairs;
    assert.equal(gap, 0);
    assert.deepEqual(first.to, second.from);
    assert.equal(first.to[3], 12800);
    assert.deepEqual([first.start, second.end], [start, end]);
    assert.equal(first.access, start + 800);
    assert.equal(second.access, 800 + end);
    assert.deepEqual([first.hops, second.hops], [1, 2]);
  }
});

test('Jeju 211 and 721-2 share the Susan 2-ri stop when the pins are off the road', async t => {
  t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(url)));
  // Search points near the stops, not coordinates assigned to the stops.
  const start = pin('A', -12421, 456443), via = pin('B', -9941, 457931);
  const end = pin('C', -8201, 457585);
  const { pairs } = await findTransfer(start, via, end, context());
  const pair = pairs.find(p => p.first.no === '211' && p.second.no === '721-2');
  assert.equal(pair.gap, 0);
  assert.equal(pair.first.to[0], '수산2리 생태체험센터');
  assert.deepEqual(pair.first.to, pair.second.from);
  assert.ok(pair.first.start + pair.second.end > 0);
  assert.equal(pair.first.start, separation(start, pair.first.from));
  assert.equal(pair.second.end, separation(end, pair.second.to));
});

test('only an identical kerb can eliminate a walk and the selected trip keeps its direction', async t => {
  const tiles = fixture(t);
  const middle = tiles[1];
  middle.s[2] = stop(11900);
  middle.r[0][10] = [[1, 0, 1, 0]];
  const search = async () => (await findTransfer(a, b, c, context())).pairs[0];
  const match = await search();
  assert.deepEqual([match.first.hops, match.second.hops, match.gap], [1, 2, 0]);
  middle.s.push([...stop(12800).slice(0, 4), 'Other platform']);
  middle.r[1][10] = [[0, 0, 3, 2]];
  assert.equal((await search()).gap, 100);
});

test('shorter walks between distinct platforms keep the original hop budget', async t => {
  const middle = fixture(t)[1];
  middle.s[2] = stop(11900);
  middle.s.push(stop(12830));
  middle.r[0][10] = [[1, 0, 1, 0]];
  middle.r[1][10] = [[0, 0, 3, 2]];
  const search = async () => (await findTransfer(a, b, c, context())).pairs[0];
  const { first, second, gap } = await search();
  assert.deepEqual([first.to[3], second.from[3], gap], [12800, 12830, 30]);
  assert.deepEqual([first.hops, second.hops], [1, 2]);
  assert.deepEqual([first.access, second.access], [800, 830]);
  middle.r[0][10] = [[1, 0, 0, 1]];
  assert.equal((await search()).gap, 100);
});

test('Jeju 131 to 231 reduces the transfer walk near Namwon without zeroing it', async t => {
  t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(url)));
  const result = await findTransfer(pin('A', -24027, 476071), pin('B', -22502, 475453),
    pin('C', -23077, 472217), context());
  const pair = result.pairs.find(p => p.first.no === '131' && p.second.no === '231');
  assert.equal(pair.gap, separation(pair.first.to, pair.second.from));
  assert.ok(pair.gap > 0 && pair.gap < 26);
});

test('a zero-walk weekday pair does not hide a shared weekend kerb', async t => {
  const [left, middle, right] = fixture(t);
  middle.s[2] = stop(11900);
  middle.r[0][10] = [[1, 0, 1, 0]];
  // Services 1 and 2 operate on weekends. They both call at 12800,
  // though their nearest individual stops are 100 metres apart.
  for (const tile of [left, middle, right]) {
    for (const row of tile.r) {
      row[7][2] = 0;
      row[8][2] = 3;
    }
  }
  left.r.push(route('3', 0, [[0, 0, 0]]));
  middle.s.push(stop(12000));
  middle.r.push(route('3', 0, [[1, 0, 3]]), route('4', 0, [[0, 0, 3]]));
  right.r.push(route('4', 0, [[1, 0, 0]]));
  const { pairs } = await findTransfer(a, b, c, context());
  assert.equal(pairs.length, 2);
  const weekend = pairs.find(p => p.days[1]);
  assert.deepEqual(weekend.days, [false, true, true]);
  assert.equal(weekend.gap, 0);
  assert.deepEqual(weekend.first.to, weekend.second.from);
  assert.equal(weekend.first.to[3], 12800);
  assert.equal(weekend.first.hops + weekend.second.hops, 3);
  assert.equal(pairs.find(p => p.days[0]).first.to[3], 12000);
});

test('a weekday connection does not mask a weekend transfer beyond the nearest bays', async t => {
  const [left, middle, right] = fixture(t);
  // Nearest calls of 1 and 2 are 400 m apart. Only the secondary
  // calls at 12800 connect on the weekend. Lines 3 and 4 run weekdays.
  for (const tile of [left, middle, right]) for (const row of tile.r) {
    row[7][2] = 0;
    row[8][2] = 3;
  }
  left.r.push(route('3', 0, [[0, 0, 0]]));
  middle.s.push(stop(12000));
  middle.r.push(route('3', 0, [[1, 0, 3]]), route('4', 0, [[0, 0, 3]]));
  right.r.push(route('4', 0, [[1, 0, 0]]));
  const { pairs } = await findTransfer(a, b, c, context());
  assert.equal(pairs.length, 2);
  const weekend = pairs.find(p => p.days[1]);
  assert.deepEqual(weekend.days, [false, true, true]);
  assert.deepEqual([weekend.first.no, weekend.second.no, weekend.gap], ['1', '2', 0]);
  assert.equal(weekend.first.to[3], 12800);
  assert.equal(pairs.find(p => p.days[0]).first.to[3], 12000);
  middle.r[0][5] = left.r[0][5] = 1;
  assert.equal((await findTransfer(a, b, c, context())).pairs.length, 1);
});

test('dense interchange preserves tied pairs, independent calendars and the last slot', async t => {
  // The nearest bays are 400 m apart. Each service also visits six bays
  // near the eastern end, with five shared stops and equal total hops.
  const tile = { s: [1500, 3800, 4200, 6500, 4500, 4510, 4520, 4530, 4540, 4550, 4560].map(stop), r: [] };
  for (let i = 0; i < 12; i++) {
    tile.r.push(route('A' + i, 0, [[0, 0, 0, 1, 4, 5, 6, 7, 8, 9]], i % 2));
    tile.r.push(route('B' + i, 0, [[0, 0, 5, 6, 7, 8, 9, 10, 2, 3]], i % 2));
  }
  let reads = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    reads++;
    return Response.json(String(url).endsWith('/bus-cells.json') ? grid : tile);
  });
  const { pairs, partial } = await findTransfer(pin('A', 1500), pin('B', 4000), pin('C', 6500), context());
  assert.equal(reads, 2);
  assert.equal(partial, true);
  assert.equal(pairs.length, 12);
  assert.equal(new Set(pairs.map(p => p.days)).size, 12);
  for (const [i, { first, second, days, gap }] of pairs.entries()) {
    const weekend = i >= 6;
    assert.deepEqual([first.no, second.no], [weekend ? 'A1' : 'A0', 'B' + (2 * (i % 6) + Number(weekend))]);
    assert.deepEqual(days, [!weekend, weekend, weekend]);
    assert.deepEqual([first.to[3], second.from[3], gap], [4510, 4510, 0]);
    assert.equal(first.hops + second.hops, 10);
  }
});
