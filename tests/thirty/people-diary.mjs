import test from 'node:test';
import assert from 'node:assert/strict';
import { session, situation } from '../../public/journey/thirty/people/session.js';
import { adjacent, category, findMoment, freshDiary, instant, matches, synchronise, validDiary }
  from '../../public/journey/thirty/people/sync.js';
import { speeds, locate } from '../../public/journey/thirty/people/journey.js';

test('a single playhead contains all six timelines including returns across midnight', () => {
  for (let level = 0; level < 8; level++) {
    const scene = situation(level);
    for (const pace of speeds) {
      const sync = synchronise(scene, pace);
      assert.equal(sync.marks[0], 0);
      assert.equal(adjacent(sync, 0, -1), undefined);
      assert.equal(adjacent(sync, sync.end, 1), undefined);
      assert.deepEqual([...new Set(sync.marks)].sort((a, b) => a - b), sync.marks);
      for (const [index, second] of sync.marks.entries()) {
        const snapshot = instant(sync, second);
        assert.equal(adjacent(sync, second, 1), sync.marks[index + 1]);
        assert.equal(adjacent(sync, second, -1), sync.marks[index - 1]);
        for (let who = 0; who < 3; who++) {
          for (const mode of ['now', 'hold']) {
            const trip = sync.pairs[who][mode];
            const rider = snapshot.rows[who][mode];
            assert.deepEqual(rider.leg, locate(trip, second));
            assert.equal(rider.underway, second < trip.arrival);
            if (second >= trip.ending) assert.equal(rider.leg, null);
          }
        }
      }
      const end = instant(sync, sync.end);
      assert.ok(end.rows.every(pair => !pair.now.leg && !pair.hold.leg));
    }
  }
});

test('each diary objective occurs in each evening and at every walking speed', () => {
  for (let level = 0; level < 8; level++) {
    for (const pace of speeds) {
      const sync = synchronise(situation(level), pace);
      for (const goal of [0, 1, 2]) {
        const n = findMoment(sync, goal, sync.end);
        assert.ok(Number.isInteger(n));
        const snapshot = instant(sync, n);
        assert.ok(matches(snapshot, goal));
        if (n > 0) assert.equal(matches(instant(sync, n - 1), goal), false);
        for (const mode of ['now', 'hold']) {
          const ids = snapshot.matches[goal][mode];
          if (!ids.length) continue;
          const riders = ids.map(i => snapshot.rows[i][mode]);
          if (goal === 0) {
            assert.ok(riders.length >= 2);
            assert.ok(riders.every(r => r.service === riders[0].service));
          } else if (goal === 1) {
            assert.ok(riders.every(r => r.leg.kind === 'transfer'));
          } else {
            assert.ok(riders.every(r => !r.underway && r.encounter));
            assert.ok(snapshot.rows.some(pair => pair[mode].underway));
          }
        }
      }
    }
  }
});

test('simultaneous travel in separate vehicles is not a shared ride', () => {
  const sync = synchronise(situation(0), 100);
  const snapshot = instant(sync, 500);
  assert.equal(snapshot.rows[0].now.onboard, true);
  assert.equal(snapshot.rows[2].now.onboard, true);
  assert.notEqual(snapshot.rows[0].now.service, snapshot.rows[2].now.service);
  assert.deepEqual(snapshot.matches[0].now, []);
});

test('walking distance decreases and the boundary switches to boarding', () => {
  const sync = synchronise(situation(0), 100);
  assert.equal(instant(sync, 0).rows[0].now.meters, 20);
  assert.equal(instant(sync, 8).rows[0].now.meters, 10);
  assert.equal(instant(sync, 16).rows[0].hold.leg.kind, 'board');
  assert.equal(instant(sync, 16).rows[0].hold.meters, 0);
  assert.equal(category('walk'), 'foot');
  assert.equal(category('transfer'), 'bus');
  assert.equal(category('instead'), 'visit');
  assert.equal(category('signal'), 'wait');
  assert.throws(() => instant(sync, sync.end + 1));
  assert.throws(() => instant(sync, -.5));
});

test('saved diary pins are valid, resumable and separate for each speed', () => {
  let saved;
  const game = session(7, null, raw => { saved = structuredClone(raw); });
  assert.equal(game.updateDiary({ ...game.diary, open: true }), false);
  game.ask();
  game.decide(true);
  const pins = [0, 1, 2].map(i => findMoment(game.sync, i, 0));
  assert.ok(game.updateDiary({ open: true, time: pins[2], goal: 2, pins }));
  assert.equal(game.speed(85), false);
  assert.ok(JSON.stringify(saved).length < 16384);
  const resumed = session(7, saved, () => {});
  assert.equal(resumed.diary.open, true);
  assert.deepEqual(resumed.diary.pins, pins);
  assert.deepEqual(resumed.completion, { hold: true, focus: 0 });
  resumed.updateDiary({ ...resumed.diary, open: false });
  resumed.speed(115);
  assert.deepEqual(resumed.diary, freshDiary());
  resumed.speed(100);
  assert.deepEqual(resumed.diary.pins, pins);
  resumed.replay();
  assert.equal(resumed.diary.open, false);
  assert.equal(resumed.completion, null);
});

test('invalid bookmarks cannot be restored or overwrite an older draft', () => {
  const sync = synchronise(situation(7), 100);
  for (const patch of [
    { open: 'yes' }, { time: -1 }, { goal: 3 }, { pins: [null] },
    { pins: [null, 0, null] }, { pins: [null, null, sync.end] }, { extra: true }
  ]) assert.ok(!validDiary({ ...freshDiary(), ...patch }, sync));
  const legacy = { v: 1, level: 7, hold: true, heard: [1, 0, 0], focus: 0, time: 45, pace: 100 };
  const older = session(7, legacy, () => {});
  assert.deepEqual(older.diary, freshDiary());
  assert.equal(older.readOnly, false);
  const invalid = session(7, { ...legacy, diaries: [null] }, () => assert.fail('overwrote diary'));
  assert.ok(invalid.readOnly);
  invalid.ask();
});
