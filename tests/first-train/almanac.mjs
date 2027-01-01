import test from 'node:test';
import assert from 'node:assert/strict';
import { departures, snapshot, waitCount, forecast, closestDry } from '../../public/journey/first-train/almanac.js';
import { nights, wetMinutes } from '../../public/journey/first-train/nights.js';
import { lines, places, nextServices } from '../../public/journey/first-train/network.js';
import { start, step, options } from '../../public/journey/first-train/engine.js';
import { journal } from '../../public/journey/first-train/journal.js';
import { notebook } from '../../public/journey/first-train/stop-cards.js';

test('the notebook only lists reachable station calls and respects service delays', () => {
  for (const [id, night] of Object.entries(nights)) {
    const s = start(id);
    for (const at of Object.keys(places)) {
      const rows = departures(s, at);
      for (const row of rows) {
        assert.ok(row.minute >= s.minute);
        assert.ok(row.stops.length > 0);
        const calls = nextServices(at, row.minute, night.delay);
        for (const stop of row.stops) {
          assert.ok(stop.minute <= night.deadline);
          const call = calls.find(c => c.line.id === row.line.id && c.to === stop.id);
          assert.equal(call.wait, 0);
          assert.equal(row.minute + call.ride, stop.minute);
        }
      }
      const state = { ...s, at };
      const schedule = snapshot(state, at);
      for (const line of lines) {
        const first = schedule.byLine.get(line.id)?.[0];
        const rides = options(state).filter(a => a.line === line.id && a.blocked !== 'late');
        assert.equal(first?.minute, rides[0]?.departure);
        assert.deepEqual(first?.stops.map(stop => stop.id) ?? [], rides.map(r => r.to));
      }
    }
  }
});

test('discount expires on the board at the same minute as in the game', () => {
  const s = step(start('transfer'), 'press/hapjeong');
  const [first, second] = snapshot(s, s.at).byLine.get('river');
  assert.equal(first.discount, 1000);
  assert.equal(second.discount, 0);
  assert.equal(first.fare, options(s).find(a => a.line === 'river').cost);
  assert.ok(departures(s, 'sangsu').every(row => row.discount === 0));
  assert.equal(waitCount(s, departures(s, 'sangsu')[0]), null);
});

test('waiting for a later bus uses legal moves with one storage write', () => {
  let writes = 0, raw = null;
  const store = {
    getItem: () => raw,
    setItem(key, next) { raw = next; writes++; }
  };
  const book = journal('clear', store);
  const second = snapshot(book.state, 'hongdae').byLine.get('owl')[1];
  const count = waitCount(book.state, second);
  assert.equal(book.wait(count), true);
  assert.equal(writes, 1);
  assert.ok(book.state.minute <= second.minute);
  assert.ok(book.state.minute > second.minute - 5);
  const ride = options(book.state).find(a => a.line === 'owl');
  assert.equal(ride.departure, second.minute);
  const resumed = journal('clear', store);
  assert.deepEqual(resumed.state, book.state);
  resumed.rewind(count - 1);
  assert.equal(resumed.state.minute, book.state.minute - 5);
});

test('a long wait is atomic on failure, including an expiring parcel', () => {
  const s = journal('clear', undefined);
  s.act('take/bread');
  const before = structuredClone(s.state);
  const last = snapshot(before, before.at).byLine.get('owl').at(-1);
  assert.equal(waitCount(before, last), null);
  for (const count of [0, 0.5, -1, 20, 100, Infinity]) {
    assert.equal(s.wait(count), false);
    assert.deepEqual(s.state, before);
    assert.deepEqual(s.moves, ['take/bread']);
  }
  assert.equal(journal('shift', undefined).wait(16), false);
});

test('dry walking advice finds the first usable five-minute boundary', () => {
  const s = start('rain');
  assert.equal(closestDry(s, 8).start, s.minute);
  const path = closestDry(s, 19);
  assert.equal(path.start, 137);
  assert.equal(wetMinutes(nights.rain, path.start, 19), 0);
  assert.equal(closestDry(s, 120), null);
  const inside = { ...s, minute: 324 };
  assert.deepEqual(forecast(inside), [{ start: 324, end: 390, rain: false }]);
  assert.equal(closestDry(inside, 66).start, 324);
  assert.equal(closestDry(inside, 67), null);
});

test('reading a remote stop or cancelling a wait leaves the real board unchanged', () => {
  const book = journal('rain', undefined);
  let rows, closed = false;
  const draw = render => {
    rows = [];
    render((done, title, text, actions = []) => {
      assert.doesNotMatch(title + text, /[가-힣]|undefined/);
      rows.push({ title, actions });
    });
  };
  notebook({ book, draw, english: true, board: () => { closed = true; } });
  const choose = name => rows.flatMap(r => r.actions).find(([n]) => n === name)[1]();
  choose('Other stops');
  rows.find(r => r.title === 'Mapo').actions[0][1]();
  choose('Remaining services');
  assert.equal(rows.flatMap(row => row.actions).length, 2);
  choose('Back to stop');
  choose('Current location');
  choose('Check walking legs');
  rows.flatMap(row => row.actions).find(([name]) => name.startsWith('Wait until'))[1]();
  choose('Do not wait');
  choose('Return to board');
  assert.ok(closed);
  assert.deepEqual(book.state, start('rain'));
});
