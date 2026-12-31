import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { libraryAreas } from '../public/journey/reading-areas.js';
import { libraryRows } from '../public/journey/reading-catalog.js';
import { dispatch, pin, shifts } from '../public/journey/library-relay/dispatch.js';
import { handoff, planner, startRun, terminal } from '../public/journey/library-relay/run.js';
import { createJournal, RECORD_LIMIT } from '../public/journey/library-relay/journal.js';
import { cityJournal } from '../public/journey/library-relay/storage.js';

function slot(initial = null) {
  return {
    data: initial,
    writes: 0,
    open() {
      return createJournal(() => this.data, data => {
        this.writes++;
        if (this.full) throw Error('Storage quota exceeded');
        if (this.denied) return false;
        this.data = JSON.parse(JSON.stringify(data));
      });
    }
  };
}
const region = '대전';
function localRoute(offset = 0) {
  const rows = [0, 100, 300].map(x => ({ name: 'L' + x, x: x + offset, z: -100 }));
  return dispatch(rows, rows[0], 'collection');
}
const route = localRoute(), other = localRoute(50);
const first = handoff(route, startRun(), route.stops[0], 0, 3);

function play(journal, route, moves) {
  let state = startRun();
  assert.ok(journal.save(region, route, state));
  for (const [at, take] of moves) {
    state = handoff(route, state, route.stops[at], at, take);
    assert.ok(journal.save(region, route, state));
  }
  assert.equal(terminal(route, state), true);
  assert.equal(journal.active(), null);
  return state;
}

const separate = [[0, 1], [1, 4], [0, 2], [2, 8], [0, 0]];
const together = [[0, 3], [1, 4], [2, 8], [0, 0]];
const extraVisit = [[0, 1], [0, 2], [1, 4], [2, 8], [0, 0]];
{
  const storage = slot(), journal = storage.open();
  play(journal, route, separate);
  assert.equal(journal.records()[0].metres, 800);
  play(journal, route, extraVisit);
  assert.equal(journal.records()[0].metres, 600);
  assert.equal(journal.records()[0].visits, 5);
  const finished = play(journal, route, together);
  const writes = storage.writes;
  assert.equal(journal.save(region, route, finished), false);
  assert.equal(storage.writes, writes);
  play(journal, route, separate);
  const best = { key: route.key, region, mode: 'collection', metres: 600, visits: 4 };
  assert.deepEqual(journal.records(), [best]);
  journal.records()[0].visits = -1;
  assert.deepEqual(storage.open().records(), [best]);
  assert.deepEqual(journal.records(), [best]);
}

{
  const storage = slot(), journal = storage.open();
  assert.ok(journal.save(region, route, first));
  const stale = storage.open();
  assert.equal(stale.save(region, other, startRun()), false);
  assert.equal(stale.save(region, route, startRun()), false);
  assert.equal(stale.save(region, route, handoff(route, startRun(), route.stops[0], 0, 1)), false);
  assert.equal(stale.cancel(other), false);
  assert.equal(stale.resume(other), null);
  const next = handoff(route, first, route.stops[1], 1, 4);
  storage.full = true;
  assert.equal(journal.save(region, route, next), false);
  assert.deepEqual(journal.resume(route), first);
  storage.full = false;
  storage.denied = true;
  assert.equal(journal.cancel(route), false);
  assert.deepEqual(storage.open().resume(route), first);
  storage.denied = false;
  assert.ok(journal.save(region, route, next));
  assert.equal(stale.cancel(route), false);
  assert.equal(stale.save(region, route, next), false);
  assert.deepEqual(storage.open().resume(route), next);
  assert.ok(storage.open().cancel(route));
  assert.equal(storage.open().active(), null);
}

{
  const storage = slot(), journal = storage.open();
  play(journal, other, together);
  let state = startRun();
  for (const [at, take] of together.slice(0,-1)) {
    state = handoff(route, state, route.stops[at], at, take);
    assert.ok(journal.save(region, route, state));
  }
  const final = handoff(route, state, route.stops[0], 0, 0);
  storage.full = true;
  assert.equal(journal.save(region, route, final), false);
  assert.deepEqual(storage.open().resume(route), state);
  assert.equal(storage.open().records().length, 1);
  storage.full = false;
  assert.ok(journal.save(region, route, final));
  assert.equal(storage.open().records().length, 2);
  assert.equal(storage.open().active(), null);
}

{
  const storage = slot(), journal = storage.open();
  play(journal, other, together);
  const attempted = structuredClone(first);
  assert.ok(journal.save(region, route, attempted));
  attempted.log[0][1] = 0;
  journal.resume(route).log[0][1] = 1;
  assert.deepEqual(journal.resume(route), first);
  assert.deepEqual(storage.open().resume(route), first);
  const damaged = structuredClone(storage.data);
  damaged.records[0].metres = 0;
  damaged.records.push(null, damaged.active, damaged.records[0]);
  damaged.active.run.log.push([0, 3]);
  const restored = slot(damaged).open();
  assert.equal(restored.active(), null);
  assert.deepEqual(restored.records().map(r => r.metres), [600]);
  assert.ok(journal.discard());
  assert.equal(storage.open().records().length, 1);
  assert.equal(storage.open().active(), null);
  assert.equal(slot({ v: 2 }).open().save(region, route, first), false);
  const broken = createJournal(() => { throw Error('read'); }, () => assert.fail('overwritten'));
  assert.equal(broken.save(region, route, first), false);
  for (const log of [null, [[1, 7]], [[0, 2, 1]], [null], [[0, 3], [0, 3]]])
    assert.equal(journal.save(region, route, { log }), false);
}

// Newer trip fields cannot be reproduced by the current replay format.
// A compatible envelope extension can be retained without interpreting it.
{
  const old = slot(), journal = old.open();
  play(journal, other, together);
  assert.ok(journal.save(region, route, first));
  old.data.future = { themes: ['poetry'] };
  for (const extend of [
    data => { data.active.run.v = 2; },
    data => { data.active.run.reservations = [3]; },
    data => { data.records[0].bagPolicy = 'reserved'; },
    data => { data.records[0].run.v = 2; },
    data => { data.revision = Number.MAX_SAFE_INTEGER; }
  ]) {
    const newer = slot(structuredClone(old.data));
    extend(newer.data);
    const previous = JSON.stringify(newer.data), reader = newer.open();
    assert.equal(reader.save(region, route, first), false);
    assert.equal(reader.discard(), false);
    assert.equal(newer.writes, 0);
    assert.equal(JSON.stringify(newer.data), previous);
  }
  assert.ok(old.open().discard());
  assert.deepEqual(old.data.future, { themes: ['poetry'] });
}

// Exercise the actual city storage adapter, including the fallback when
// the city has not saved a first stamp yet.
{
  let raw = null, writes = 0, full = false;
  const storage = {
    getItem(key) { assert.equal(key, 'koreaCityStamps'); return raw; },
    setItem(key, value) {
      assert.equal(key, 'koreaCityStamps');
      if (full) throw Error('quota');
      writes++;
      raw = value;
    }
  };
  const city = { cities: { Seoul: 42 } };
  const j = cityJournal(city, storage);
  full = true;
  assert.equal(j.save(region, route, first), false);
  assert.equal(raw, null);
  assert.equal(Object.hasOwn(city, 'libraryRelay'), false);
  full = false;
  assert.ok(j.save(region, route, first));
  assert.deepEqual(JSON.parse(raw), city);
  const immutable = Object.defineProperty({}, 'libraryRelay', { value: city.libraryRelay, enumerable: true });
  assert.equal(cityJournal(immutable, storage).cancel(route), false);
  assert.equal(writes, 1);
  const next = handoff(route, first, route.stops[1], 1, 4);
  raw = JSON.stringify({ ...city, album: { foreign: [1, 3] } });
  assert.ok(j.save(region, route, next));
  assert.deepEqual(JSON.parse(raw).album, { foreign: [1, 3] });
  assert.deepEqual(cityJournal(JSON.parse(raw), storage).resume(route), next);

  // Another tab replaces the relay between validation and the final city
  // read. Its result survives. No successful change leaks into this tab.
  const stale = cityJournal(city, storage);
  const changed = JSON.parse(raw);
  changed.libraryRelay.revision++;
  changed.libraryRelay.active = null;
  let checks = 0;
  storage.getItem = () => {
    if (++checks === 2) raw = JSON.stringify(changed);
    return raw;
  };
  assert.equal(stale.cancel(route), false);
  assert.deepEqual(JSON.parse(raw), changed);
  assert.deepEqual(stale.resume(route), next);
  assert.equal(writes, 2);

  for (const removed of [null, '{}', '[]', 'bad JSON']) {
    raw = removed;
    assert.equal(cityJournal(city, storage).save(region, other, startRun()), false);
    assert.equal(raw, removed);
  }
  assert.equal(writes, 2);
}

// Reload every handoff in every province. Inventory and distance come from
// the log even if the caller is still holding a previous display total.
let completed = 0;
for (const [label,,url] of libraryAreas) {
  const rows = libraryRows(JSON.parse(readFileSync(url)), label, {x:0,z:0}, x => x);
  const storage = slot();
  for (const mode of Object.keys(shifts)) {
    const trip = dispatch(rows, rows[0], mode), hint = planner(trip);
    let state = startRun();
    assert.ok(storage.open().save(label, trip, state));
    while (!terminal(trip, state)) {
      const j = storage.open();
      assert.deepEqual(j.active(), { region: label, mode, home: pin(rows[0]) });
      assert.deepEqual(j.resume(trip), state);
      const { at, take } = hint(state).move;
      state = handoff(trip, state, trip.stops[at], at, take);
      assert.ok(j.save(label, trip, { ...state, metres: 0 }));
    }
    assert.equal(storage.open().records()[0].metres, state.metres);
    assert.equal(storage.open().active(), null);
    completed++;
  }
}

const many = slot(), shelf = many.open();
for (let i = 0; i <= RECORD_LIMIT; i++) play(shelf, localRoute(i), together);
assert.equal(many.open().records().length, RECORD_LIMIT);
assert.ok(!many.open().records().some(item => item.key === route.key));
assert.ok(JSON.stringify(many.data).length < 16384);
console.log('Library journal passed', { completed, records: RECORD_LIMIT });
