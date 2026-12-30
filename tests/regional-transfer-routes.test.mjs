import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { findLocal } from '../public/app-ext/regional/access/local-search.js';
import { findTransfer } from '../public/app-ext/regional/access/local-transfer.js';
import { separation } from '../public/app-ext/regional/access/plan.js';

// Named stops from public/bus/<region>/t_*.json, rounded to game metres.
// These are route and service-day matches, not guaranteed departure times.
const stop = (name, x, z) => [name, '', 'p', x, z];
const fixtures = [
  ['Gimje township office to school', '23', '11',
    stop('청하면사무소', -12141, 184511), stop('농협시지부', -7636, 195682), stop('백룡초등학교', -14699, 205122)],
  ['Cheorwon village halls via market', '1-2', '12',
    stop('석담동마을회관', 28334, -70658), stop('동송시장', 21223, -71351), stop('오지3리 마을회관', 21742, -66705)],
  ['Jeungpyeong station to rural village', '304-3', '203-1',
    stop('음성공용버스터미널', 62788, 70128), stop('증평역', 53403, 87439), stop('문방리-성산마을', 58979, 90261)],
  ['Bonghwa via Chunyang', '50', '61',
    stop('봉화공용터미널', 155124, 74912), stop('춘양공용버스터미널', 170793, 70068), stop('갯마을', 180035, 78152)],
  ['Geoje to Guyeong ferry landing', '54-1', '31-1',
    stop('다포회관', 145164, 314924), stop('고현버스터미널', 145236, 296841), stop('구영선착장', 151553, 281386)],
  ['Namhae to Darangyi village', '304', '401',
    stop('용강마을앞', 80951, 292904), stop('남해공용터미널(시점)', 81171, 302307), stop('가천다랭이마을', 80886, 314810)],
  ['Jeju beach to Unjin passenger terminal', '295', '500',
    stop('광치기해변', -4789, 456473), stop('서귀포환승정류장(서귀포등기소)', -36901, 478572),
    stop('모슬포 남항 여객선 터미널(운진항)', -63589, 483246)],
  ['Jangheung villages share a stop before the terminal bays', '21-3-5', '15-2-1',
    stop('병동마을', -5799, 303941), stop('장흥시외버스터미널', -5992, 320557), stop('내동마을', -8590, 317357),
    { shared: stop('건산마을', -6444, 320190) }],
  ['Mungyeong weekday-only connection in a capped result', '310', '48-2',
    stop('가은터미널', 95630, 102050), stop('점촌시내버스정류장', 108257, 107076), stop('양범1리-이안면사무소', 103289, 109970),
    { days: [true, false, false], partial: true }]
];

for (const [title, left, right, a, b, c, expected = {}] of fixtures) {
  test(title, async t => {
    const context = { signal: new AbortController().signal };
    t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(new URL(url))));
    // A missing direct result is only meaningful when the search was complete.
    assert.deepEqual(await findLocal(a, c, context), { rides: [], partial: false });
    const { pairs, partial } = await findTransfer(a, b, c, context);
    assert.equal(partial, expected.partial ?? false);
    const match = pairs.find(p => p.first.no === left && p.second.no === right);
    assert.ok(match, left + ' to ' + right);
    const { first, second, gap, days } = match;
    const via = expected.shared ?? b;
    assert.deepEqual([first.from[0], first.to[0], second.from[0], second.to[0]], [a[0], via[0], via[0], c[0]]);
    if (expected.shared) {
      // The terminal still has two distinct bays. Searching both legs
      // together should find the common stop and save two bus stops.
      const inbound = (await findLocal(a, b, context)).rides.find(r => r.no === left);
      const onward = (await findLocal(b, c, context)).rides.find(r => r.no === right);
      assert.deepEqual([inbound.to[0], onward.from[0]], [b[0], b[0]]);
      assert.equal(separation(inbound.to, onward.from), Math.hypot(5, 28));
      assert.deepEqual([inbound.hops, onward.hops], [16, 10]);
      assert.deepEqual([first.hops, second.hops], [15, 9]);
      assert.equal(separation(first.to, via), 0);
      assert.deepEqual(first.to, second.from);
    }
    assert.equal(first.start + second.end, 0);
    assert.equal(gap, 0);
    assert.deepEqual(days, expected.days ?? [true, true, true]);
    for (const p of pairs) {
      assert.notEqual(p.first.no, p.second.no);
      assert.equal(p.gap, separation(p.first.to, p.second.from));
      assert.ok(p.gap <= 200 && p.first.start + p.gap + p.second.end < separation(a, c));
      assert.ok(p.days.some(Boolean));
      assert.deepEqual(p.days, p.first.counts.map((v, i) => v > 0 && p.second.counts[i] > 0));
    }
  });
}
