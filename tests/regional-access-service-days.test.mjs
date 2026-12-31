import assert from 'node:assert/strict';
import test from 'node:test';
import { findTransfer } from '../public/app-ext/regional/access/local-transfer.js';

const pin = (name, x, z = 4000) => [name, '', 'p', x, z];
const origin = pin('Village', 1000);
const via = pin('Town hall', 2000);
const end = pin('Port', 6000);
const boarding = pin('Lane', 1000, 4600);
const bay = pin('Junction', 2000, 4600);

// The first bus is useful only when changing at the junction. Walking
// from there back to the town hall would be longer than walking directly.
async function search(serviceDay, ordinaryFirst, activeDay) {
  const tile = { s: [], r: [] };
  function route(no, from, to, active) {
    const ids = [from, to].map(([name, , , x, z]) =>
      tile.s.push([10 * x, 10 * z, 0, 0, name]) - 1);
    const runs = [0, 1, 2].map(day => [510, 900, +active(day)]);
    tile.r.push([no, no, 4, '', '', 1, 0, ...runs, [[0, 0, ...ids]]]);
  }
  route('11', boarding, bay, d => d === activeDay);
  route('22', origin, via, d => d !== activeDay);
  if (ordinaryFirst) tile.r.reverse();
  route('33', bay, end, d => d === activeDay);
  route('44', via, end, d => d !== activeDay);
  let reads = 0;
  const plan = () => ({ files: [{ region: 'jeolla', key: '0_0' }], partial: false, serviceDay });
  const result = await findTransfer(origin, via, end, {
    signal: new AbortController().signal,
    readTile: async () => { reads++; return tile; }
  }, () => ({ first: plan(), next: plan() }));
  assert.equal(reads, 1);
  assert.equal(result.partial, false);
  return result.pairs.map(({ first, second, days, gap }) => [first.no, second.no, days, gap]);
}

for (const day of [0, 1, 2]) {
  test('off-day services preserve the junction transfer on day ' + day, async () => {
    for (const ordinaryFirst of [false, true]) {
      const days = [0, 1, 2].map(d => d === day);
      assert.deepEqual(await search(day, ordinaryFirst, day), [['11', '33', days, 0]]);
      assert.deepEqual(await search((day + 1) % 3, ordinaryFirst, day),
        [['22', '44', days.map(value => !value), 0]]);
    }
  });
}
