import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { accessGuide } from '../public/app-ext/regional/access/guide.js';
import { snapshot } from '../public/app-ext/regional/access/trip.js';

const pin = (name, x, z = 0) => [name, '', 'p', x, z];
const run = (action, previous, kept, signal = new AbortController().signal) =>
  accessGuide('access:' + action, { previous, signal, enN: s => s, kept });

for (const [town, a, centre, b, via] of [
  ['Iksan', pin('강경 터미널', 3352, 156367), pin('이리송학초등학교', -3291, 180794),
    pin('하장곤마을', -8308, 173406), '시외.고속버스터미널'],
  ['Geoje', pin('다포회관', 145164, 314924), pin('중곡초등학교', 145708, 296458),
    pin('구영선착장', 151553, 281386), '고현버스터미널'],
  ['Jeju', pin('제주국제공항입구', -42478, 450771), pin('푸른열매작은도서관', -30544, 447344),
    pin('스위스마을 입구', -26791, 452121), '조천환승정류장(조천우체국)']
]) {
  test(town + ' replaces the search centre only on request and keeps boarding locators', async t => {
    let reads = 0;
    t.mock.method(globalThis, 'fetch', async url => {
      reads++;
      return new Response(readFileSync(url));
    });
    const stops = [a, centre, b], kept = snapshot(stops);
    const list = await run('localvia:0', { access: { stops } }, kept);
    const i = list.access.pairs.findIndex(p => p.first.to[0] === via && !p.gap);
    assert.ok(i >= 0);
    const before = reads;
    const detail = await run('localpair:' + i, list, kept);
    assert.equal(detail.tripUpdate, undefined);
    assert.deepEqual((await run('back', detail, kept)).access.stops, kept);
    assert.match(detail.head, /access:localchange:/);
    const changed = await run('localchange:' + i, detail, kept);
    assert.deepEqual(changed.access.stops, [a, detail.rows[1], b]);
    assert.ok(changed.access.stops[1][6].bus);
    assert.equal(changed.tripUpdate, undefined);
    assert.deepEqual(kept, [a, centre, b]);
    assert.deepEqual(stops, kept);
    const confirm = await run('tripkeep', changed, kept);
    assert.equal(confirm.tripUpdate, undefined);
    assert.match(confirm.head, /access:tripreplace/);
    const saved = await run('tripreplace', confirm, kept);
    assert.deepEqual(saved.tripUpdate, changed.access.stops);
    const resumed = await run('tripresume', saved, saved.tripUpdate);
    assert.deepEqual(resumed.access.stops, changed.access.stops);
    assert.equal(reads, before);
    await assert.rejects(run('localchange:' + i, list, kept), /Select a transfer/);
    const controller = new AbortController();
    controller.abort();
    await assert.rejects(run('localchange:' + i, detail, kept, controller.signal), { name: 'AbortError' });
  });
}

const bus = (name, x) => [name, '버스 정류장, 추정 위치', 'p', x, 0, '', { bus: 'jeju/0_0' }];
const ride = (from, to) => ({ from, to, start: 12, end: 13, no: '7', hops: 2, counts: [2, 1, 0] });
const first = ride(bus('A', 100), bus('X', 400));
const second = ride(bus('X', 470), bus('B', 700));
const pairs = [{ first, second, days: [true, true, false], gap: 70 }];
const centre = pin('near', 460);
const open = (stops, via = 0) => run('localpair:0', { access: { stops, via, pairs } });

test('a walk between same-name stops is never collapsed to fit the remaining slots', async () => {
  const a = pin('a', 0), b = pin('b', 800);
  const detail = await open([a, centre, b]);
  assert.match(detail.head, /access:localchange:0/);
  assert.doesNotMatch(detail.head, /access:localroute:0/);
  assert.deepEqual((await run('localchange:0', detail)).access.stops, [a, first.to, second.from, b]);
  await assert.rejects(run('localroute:0', detail), /Too many stops/);
  const full = await open([pin('before', -500), a, centre, b, pin('after', 900)], 1);
  assert.doesNotMatch(full.head, /access:local(change|route):/);
  await assert.rejects(run('localchange:0', full), /Too many stops/);
});

test('reuse the pinned outer stop when the local stop label and distance agree', async () => {
  const a = bus('A', 115), b = pin('end', 800);
  const detail = await open([a, centre, b]);
  assert.match(detail.head, /access:localroute:0/);
  const trip = await run('localroute:0', detail);
  assert.deepEqual(trip.access.stops, [a, first.to, second.from, second.to, b]);
  for (const other of [bus('A', 116), bus('other', 115)]) {
    assert.doesNotMatch((await open([other, centre, b])).head, /access:localroute:0/);
  }
  const repeated = await open([first.to, a, centre, b], 1);
  assert.doesNotMatch(repeated.head, /access:local(change|route):/);
  await assert.rejects(run('localchange:0', repeated), /Repeated stop/);
});

test('a shared stop keeps the next operator between Chungcheong and Gangwon', async t => {
  t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(url)));
  const via = ['송한2리입구앞', '버스 정류장, 추정 위치', 'p', 111162, 38951, '', { bus: 'chungcheong/13_4' }];
  const stops = [pin('금마', 111404, 36714), via, pin('계야', 107742, 32310)];
  const list = await run('localvia:0', { access: { stops } });
  const i = list.access.pairs.findIndex(p => p.first.no === '950' && p.second.no === '주천~운학');
  assert.ok(i >= 0);
  const { first, second, gap } = list.access.pairs[i];
  assert.equal(gap, 0);
  assert.deepEqual(first.to, via);
  assert.equal(second.from[6].bus, 'gangwon/13_4');
  const detail = await run('localpair:' + i, list);
  assert.deepEqual(detail.rows, [first.from, second.from, second.to]);
  assert.match(detail.head, /access:localchange:/);
  const changed = await run('localchange:' + i, detail);
  assert.equal(via[6].bus, 'chungcheong/13_4');
  const saved = snapshot(changed.access.stops);
  const resumed = await run('tripresume', changed, saved);
  assert.deepEqual(resumed.access.stops, [stops[0], second.from, stops[2]]);
  for (const [leg, ride] of [first, second].entries()) {
    const guide = await run('localleg:' + leg, resumed, saved);
    assert.ok(guide.access.rides.some(r => r.no === ride.no));
    const board = await run('bus', { access: { stops: detail.rows.slice(0, leg + 1) } });
    assert.ok(board.access.links.some(link => link.lines.includes(ride.no)));
  }
});
