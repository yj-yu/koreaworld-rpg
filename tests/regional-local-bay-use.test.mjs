import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { bestRides, collectTile } from '../public/app-ext/regional/access/local-rides.js';
import { findLocal } from '../public/app-ext/regional/access/local-search.js';
import { findTransfer } from '../public/app-ext/regional/access/local-transfer.js';

const pin = (name, x, z) => [name, '', 'p', x, z];
const exit = pin('원주역(하차전용)', 83280, 27826);
const pickup = pin('원주역(흥업방면)(승차전용)', 83288, 27852);
const origin = pin('부영아파트사거리', 83561, 26093);
const end = pin('자감촌침례교회', 82662, 29097);
const gap = Math.hypot(8, 26);

test('Wonju riders walk between the signed bays even when two lines share both calls', async t => {
  t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(new URL(url))));
  const { rides } = await findLocal(exit, end, {});
  const line = rides.find(r => r.no === '5-2');
  assert.equal(line.from[0], pickup[0]);
  assert.equal(line.start, gap);
  assert.equal(line.to[0], end[0]);
  const inbound = await findLocal(origin, pickup, {});
  assert.equal(inbound.rides.find(r => r.no === '5-2').to[0], exit[0]);
  const through = await findLocal(origin, end, {});
  assert(through.rides.some(r => r.no === '5-2' && !r.access));

  for (const via of [exit, pickup]) {
    const { pairs } = await findTransfer(origin, via, end, {});
    const pair = pairs.find(p => p.first.no === '111' && p.second.no === '5-2');
    assert.equal(pair.first.to[0], exit[0]);
    assert.equal(pair.second.from[0], pickup[0]);
    assert.equal(pair.gap, gap);
    for (const p of pairs) {
      assert.doesNotMatch(p.first.to[0], /승차전용/);
      assert.doesNotMatch(p.second.from[0], /하차전용/);
    }
  }
});

test('Gyeongju route 605 boards at the regular stop instead of the drop-off sign', async t => {
  t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(new URL(url))));
  const { rides } = await findLocal(pin('부영2단지 하차', 207654, 210117), pin('(구)모화역', 207683, 209034), {});
  const ride = rides.find(r => r.no === '605');
  assert.equal(ride.from[0], '부영2단지');
  assert(ride.start > 0 && ride.start < 40);
  assert.equal(ride.end, 0);
});

test('only a signed restriction changes the tile reach mask, including at the last route index', () => {
  const a = pin('A', 0, 0), b = pin('B', 3000, 0);
  for (const [start, finish, mask] of [
    ['역 하차장', '역(승차전용)', 0],
    ['역 하차', '학교', 2],
    ['시장', '역(승차전용)', 1],
    ['역(승차전용)', '역(하차전용)', 3],
    ['하차면', '원평노을지하차도', 3],
    ['승하차', '승차장', 3]
  ]) {
    const routes = new Map();
    const s = [[0, 0, 0, 0, start], [30000, 0, 0, 0, finish]];
    const r = [['route', '27', 4, '', '', 0, 0, [480, 840, 2], 0, 0, [[998, 0, 0, 1]]]];
    assert.equal(collectTile(routes, 'gangwon', { s, r }, a, b), mask);
    const rides = bestRides(routes, a, b);
    assert.equal(rides.length, mask === 3 ? 1 : 0);
    assert.deepEqual(routes.get('gangwon/route').calls.map(call => call.index), [998, 999]);
  }
});
