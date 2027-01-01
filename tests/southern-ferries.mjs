import assert from 'node:assert/strict';
import { piers } from '../public/journey/islands/piers.js';
import { sailings, itineraries, next, arrivalSummaries } from '../public/journey/islands/network.js';
import { openBook, rescue } from '../public/journey/islands/log.js';
import { validPlan, prepare, remaining, advance, returnPlan } from '../public/journey/islands/connections.js';
import { mainlandOptions, matchingExit, lastConnection, localPier } from '../public/journey/islands/return-window.js';

const crossings = [
  'gaochi/saryang', 'unjin/mara', 'sani/mara', 'songgong/heuksan', 'singi/yeocheon',
  'hwaheung/soan', 'junghwa/yokji', 'tong/dumi', 'mukho/sadong',
];
const times = [0, 389, 390, 405, 720, 1080, 1081, 1439];

for (const origin of Object.keys(piers)) {
  for (const time of times) {
    const full = itineraries(origin, time);
    const summary = new Map(Array.from(arrivalSummaries(origin, time), r => [r.to, r]));
    assert.equal(summary.size, full.length);
    for (const { to, end, legs } of full) {
      assert.deepEqual(summary.get(to), { to, end, legs: legs.length });
    }
  }
}

for (const id of crossings) {
  const { a, b } = sailings.find(e => e.id === id);
  for (const [from, to] of [[a, b], [b, a]]) {
    const trip = itineraries(from, 360).find(t => t.to === to);
    assert.equal(trip.legs.length, 1, id);
    assert.equal(trip.legs[0].id, id);
    assert.equal(trip.legs[0].schedule, 'estimate');
    assert.equal(localPier(piers[from])?.id, piers[from].island ? from : undefined);
    assert(validPlan(returnPlan(prepare(trip), trip.legs[0])));

    const store = new Map();
    const book = () => openBook('traveller', { getItem: k => store.get(k), setItem: (k, v) => store.set(k, v) });
    const env = pier => ({ position: piers[pier], mode: 'foot', at: Date.UTC(2026, 0, 1) });
    const board = { type: 'board', pier: from, to };
    assert.equal(book().apply(board, { ...env(from), weather: { mode: 'wind' } }).error, 'wind');
    assert.ok(book().apply(board, env(from)).state.trip);
    assert.equal(book().apply({ type: 'land' }, env(from)).error, 'away');
    assert.equal(book().apply({ type: 'land' }, env(to)).stamp, piers[to].island ? to : null);
    assert.ok(book().current().visits[to]);
  }
}

for (const start of new Set(crossings.flatMap(id => id.split('/')).filter(k => piers[k].island))) {
  for (const time of times) {
    const exits = mainlandOptions(start, time);
    assert(exits.length, start);
    for (const exit of exits) {
      assert(!piers[exit.to].island);
      assert.equal(rescue({ home: exit.to }, piers[start]), exit.to);
      assert(exit.legs.every(e => piers[e.from].island));
      let plan = matchingExit(exit, time);
      let minute = time;
      for (const leg of exit.legs) {
        assert(validPlan(plan));
        const rest = remaining(plan, minute);
        assert.equal(rest.end, exit.end);
        const step = rest.legs[0];
        assert.equal(step.to, leg.to);
        assert.deepEqual(next(step, minute), { start: leg.start, end: leg.end });
        plan = advance(plan, step);
        minute = step.end + 15;
      }
      assert.equal(plan, null);
      const last = lastConnection(start, exit.to, 1439, true);
      assert(last);
      const arrival = t => itineraries(start, t, { exitOnly: true }).find(r => r.to === exit.to).end;
      assert(arrival(last.start) <= 1439);
      assert(arrival(last.start + 1) > 1439);
    }
  }
}
console.log('PASS southern crossings, saved trips, journal summaries and rescue deadlines');
