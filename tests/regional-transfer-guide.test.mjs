import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { accessGuide } from '../public/app-ext/regional/access/guide.js';

const stop = (name, x, z) => [name, '', 'p', x, z];
const route = [
  stop('병동마을', -5799, 303941),
  stop('장흥시외버스터미널', -5992, 320557),
  stop('내동마을', -8590, 317357)
];

function guide(t, stops = route) {
  const controller = new AbortController();
  const requests = [];
  t.mock.method(globalThis, 'fetch', async url => {
    requests.push(String(url));
    return new Response(readFileSync(new URL(url)));
  });
  const previous = { access: { base: { rows: stops }, stops } };
  const open = (command, page = previous) => accessGuide('access:' + command, {
    previous: page, enN: s => s, signal: controller.signal
  });
  return { open, requests, controller };
}

test('two stops have direct service controls only, without a route lookup', async t => {
  const { open, requests } = guide(t, route.slice(0, 2));
  const page = await open('local');
  assert.match(page.head, /localleg:0/);
  assert.doesNotMatch(page.head, /localvia/);
  await assert.rejects(open('localvia:0', page));
  assert.equal(requests.length, 0);
});

test('shared stop preview retains the requested terminal without fetching twice', async t => {
  const { open, requests } = guide(t);
  const menu = await open('local');
  assert.match(menu.head, /localvia:0/);
  assert.equal(requests.length, 0);
  const choices = await open('localvia:0', menu);
  assert.match(choices.head, /환승 시간과 도보 경로/);
  const i = choices.access.pairs.findIndex(p => p.first.no === '21-3-5' && p.second.no === '15-2-1');
  assert.ok(i >= 0);
  const count = requests.length;
  assert.equal(count, new Set(requests).size);
  assert.ok(count <= 9);
  const detail = await open('localpair:' + i, choices);
  assert.match(detail.head, /병동마을 → 장흥시외버스터미널 → 내동마을/);
  assert.match(detail.head, /환승 정류장 사이 직선거리<\/b><b>0 m/);
  assert.deepEqual(detail.rows.map(row => row[0]), ['병동마을', '건산마을', '내동마을']);
  assert.deepEqual(detail.rows[1].slice(3, 5), [-6444, 320190]);
  assert.deepEqual(detail.access.stops[1], stop('장흥시외버스터미널', -5992, 320557));
  const again = await open('localpairs', detail);
  assert.deepEqual(again, choices);
  const plan = await open('back', again);
  assert.deepEqual(plan.access.stops, route);
  assert.ok(!plan.access.pairs);
  assert.equal(requests.length, count);
  await assert.rejects(open('localpair:99', choices));
  await assert.rejects(open('localvia:00', menu));
});

test('same-name bays at Namwon keep distinct pins and their walking gap', async t => {
  const { open } = guide(t, [
    stop('남원생활체육관', -24027, 476071),
    stop('남원읍사무소', -22502, 475453),
    stop('의귀초등학교', -23077, 472217)
  ]);
  const choices = await open('localvia:0');
  const i = choices.access.pairs.findIndex(p => p.first.no === '131' && p.second.no === '231');
  assert.ok(i >= 0);
  const detail = await open('localpair:' + i, choices);
  assert.match(detail.head, /환승 정류장 사이 직선거리<\/b><b>25 m/);
  assert.equal(detail.rows.length, 4);
  assert.equal(detail.rows[1][0], detail.rows[2][0]);
  assert.deepEqual(detail.rows.slice(1, 3).map(row => row.slice(3, 5)), [[-22666, 475529], [-22688, 475517]]);
});

test('a failed search is retryable and an aborted one never returns a page', async t => {
  const { open, controller } = guide(t);
  fetch.mock.mockImplementationOnce(() => { throw Error('offline'); });
  const retry = await open('localvia:0');
  assert.match(retry.head, /role=alert/);
  assert.match(retry.head, /localvia:0/);
  assert.ok((await open('localvia:0', retry)).access.pairs.length);
  controller.abort();
  await assert.rejects(open('localvia:0', retry), { name: 'AbortError' });
});
