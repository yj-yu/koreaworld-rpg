import test from 'node:test';
import assert from 'node:assert/strict';
import { titles } from '../../public/journey/thirty/people/titles.js';
import { names } from '../../public/journey/thirty/people/names.js';
import { situation, session } from '../../public/journey/thirty/people/session.js';
import { journey, compare, locate, clock, duration, walking, speeds, redWait, nextService }
  from '../../public/journey/thirty/people/journey.js';

test('eight independently authored settings, voices and endings', () => {
  assert.equal(titles.length, 8);
  const labels = new Set();
  const endings = new Set();
  const origins = new Set();
  for (let level = 0; level < titles.length; level++) {
    const scene = situation(level);
    origins.add(scene.origin[0]);
    assert.deepEqual(names(level), scene.people.map(person => person.label));
    assert.equal(scene.people.length, 3);
    for (const person of scene.people) {
      for (const key of ['label', 'destination', 'sight', 'reply', 'question', 'aside', 'meet', 'other']) {
        const [ko, en] = person[key];
        assert.match(ko, /[가-힣]/);
        assert.doesNotMatch(en, /[가-힣]/);
        assert.ok(en.trim().length);
      }
      labels.add(person.label[0]);
      endings.add(person.meet[0]);
      endings.add(person.other[0]);
    }
  }
  assert.equal(origins.size, 8);
  assert.equal(labels.size, 24);
  assert.equal(endings.size, 48);
});

test('crossing boundaries and connections are inclusive at the departure second', () => {
  const signal = { period: 90, green: 50, phase: 0 };
  assert.equal(redWait(signal, 49), 0);
  assert.equal(redWait(signal, 50), 40);
  assert.equal(redWait(signal, 89), 1);
  assert.equal(redWait(signal, 90), 0);
  assert.equal(nextService(70, 700, 300), 100);
  assert.equal(nextService(100, 700, 300), 100);
  assert.equal(nextService(101, 700, 300), 400);
  assert.equal(nextService(700, 700, 300), 700);
  assert.equal(nextService(701, 700, 300), 1000);
  assert.equal(walking(101, 100), 101);
  assert.equal(walking(101, 120), 85);
  assert.equal(walking(101, 100, 115), 88);
  assert.equal(duration(60), '1:00');
});

test('three seconds for boarding and five for transfers change exact ties', () => {
  const scene = situation(0);
  scene.people[0].speed = 100;
  scene.people[0].approach = 27;
  assert.equal(journey(scene, 0, true).departure, 30);
  scene.people[0].approach++;
  assert.equal(journey(scene, 0, true).departure, scene.interval);
  const link = { ...scene.people[1].transfer };
  const ready = journey(scene, 1, false).alight + 80 + 5;
  scene.people[1].transfer = { ...link, reference: ready };
  assert.equal(journey(scene, 1, false).connection.wait, 0);
  scene.people[1].transfer.meters++;
  assert.equal(journey(scene, 1, false).connection.wait, link.interval - 1);
});

test('meeting window includes the last second and leaves an early traveler waiting', () => {
  const scene = situation(1);
  const trip = journey(scene, 0, true);
  const person = scene.people[0];
  assert.ok(trip.arrival < person.open);
  assert.equal(trip.contact, person.open);
  assert.equal(trip.legs.at(-2).kind, 'early');
  person.open = trip.arrival - 30;
  person.close = trip.arrival;
  assert.equal(journey(scene, 0, true).met, true);
  person.close--;
  const later = journey(scene, 0, true);
  assert.equal(later.met, false);
  assert.equal(later.contact, later.arrival);
  assert.equal(later.event, person.other);
});

test('the traffic signal can absorb, reduce or enlarge the gap without changing the headway', () => {
  const offsets = titles.map((_, level) => {
    const { now, hold } = compare(situation(level), 1);
    return hold.alight - now.alight;
  });
  assert.deepEqual(offsets, [30, 11, 66, 0, 29, 30, 76, 30]);
  const { now, hold } = compare(situation(3), 1);
  assert.equal(now.arrival, hold.arrival);
  assert.equal(now.connection.leave, hold.connection.leave);
});

test('a small departure change can produce an entire headway of difference', () => {
  const scene = situation(0);
  const { now, hold } = compare(scene, 1);
  assert.equal(now.connection.ready, 460);
  assert.equal(hold.connection.ready, 490);
  assert.equal(now.connection.leave, 475);
  assert.equal(hold.arrival - now.arrival, 480);
  assert.equal(now.met, true);
  assert.equal(hold.met, false);
});

test('the bridge episode crosses midnight without wrapping simulation time', () => {
  const scene = situation(7);
  assert.equal(clock(scene), '23:52:30');
  assert.equal(clock(scene, 449), '23:59:59');
  assert.equal(clock(scene, 450), '00:00:00 +1');
  const { now, hold } = compare(scene, 0);
  assert.equal(hold.contact, 450);
  assert.equal(clock(scene, now.arrival), '00:14:03 +1');
  assert.equal(clock(scene, hold.arrival), '23:59:33');
});

for (let level = 0; level < titles.length; level++) {
  test('continuous walking, riding and encounter timeline / ' + titles[level][1], () => {
    const scene = situation(level);
    assert.ok(scene.people.some(person => person.transfer));
    assert.equal(journey(scene, 0, false).missed, true);
    assert.equal(journey(scene, 0, true).missed, false);
    for (let i = 0; i < 3; i++) {
      for (const speed of speeds) {
        const { now, hold, marks } = compare(scene, i, speed);
        assert.deepEqual(marks, [...new Set(marks)].sort((a, b) => a - b));
        assert.equal(marks.at(-1), Math.max(now.ending, hold.ending));
        for (const trip of [now, hold]) {
          let time = 0;
          for (const leg of trip.legs) {
            assert.equal(leg.start, time);
            assert.ok(leg.end > time);
            assert.ok(marks.includes(leg.end));
            assert.equal(locate(trip, time).kind, leg.kind);
            assert.equal(locate(trip, time).fraction, 0);
            assert.equal(locate(trip, leg.end - 1).remaining, 1);
            assert.equal(locate(trip, leg.end - 1).kind, leg.kind);
            time = leg.end;
          }
          assert.equal(trip.ending, time);
          assert.equal(locate(trip, time), null);
          assert.ok(trip.arrival <= trip.contact);
          if (trip.connection) {
            assert.ok(trip.connection.leave >= trip.connection.ready);
            assert.ok(trip.connection.wait < scene.people[i].transfer.interval);
          }
        }
      }
    }
  });
}

test('changing the walking estimate can switch buses and then restore the original journey', () => {
  const scene = situation(7);
  const original = compare(scene, 0);
  const slower = compare(scene, 0, 85);
  assert.equal(slower.now.departure, slower.hold.departure);
  assert.ok(original.now.departure !== original.hold.departure);
  assert.deepEqual(compare(scene, 0), original);
  assert.throws(() => compare(scene, -1));
  assert.throws(() => compare(scene, 0, 112));
  assert.throws(() => situation(20));
});

test('a conversation gates departure, while replay preserves listening and resets hypothetical time', () => {
  const saves = [];
  const game = session(2, null, draft => saves.push(draft));
  assert.equal(game.completion, null);
  assert.equal(game.decide(true), false);
  assert.equal(game.speed(85), false);
  assert.equal(game.seek(30), false);
  assert.equal(game.focus(3), false);
  assert.equal(game.focus(1), true);
  assert.ok(game.ask());
  assert.ok(game.ask());
  assert.equal(game.ask(), false);
  assert.ok(game.decide(false));
  assert.equal(game.decide(true), false);
  assert.equal(game.ask(), false);
  assert.deepEqual(game.completion, { hold: false, focus: 1 });
  assert.deepEqual(saves[0].heard, [0, 0, 0]);
  assert.ok(game.focus(2));
  assert.ok(game.speed(115));
  assert.ok(game.seek(10));
  assert.equal(game.seek(-1), false);
  assert.equal(game.seek(9999999), false);
  const draft = JSON.stringify(saves.at(-1));
  assert.ok(draft.length < 16384);
  const restored = session(2, JSON.parse(draft), () => {});
  assert.deepEqual(restored.result, game.result);
  assert.deepEqual(restored.completion, { hold: false, focus: 2 });
  assert.equal(restored.state.time, 10);
  assert.ok(restored.replay());
  assert.equal(restored.state.pace, 100);
  assert.equal(restored.state.time, 0);
  assert.ok(restored.canChoose);
  assert.ok(restored.decide(true));
  assert.deepEqual(restored.completion, { hold: true, focus: 2 });
});

test('unknown drafts are never overwritten and a stale playhead is clamped', () => {
  const valid = { v: 1, level: 0, focus: 1, heard: [1, 1, 0], hold: true, pace: 100, time: 999999 };
  for (const patch of [
    { v: 2 }, { level: 1 }, { focus: -1 }, { heard: [0, 0, 0] }, { heard: [1, 3, 2] },
    { heard: [true, 1, 0] }, { hold: 0 }, { pace: 0 }, { time: -1 }, { future: true }
  ]) {
    const game = session(0, { ...valid, ...patch }, () => assert.fail('draft overwritten'));
    assert.equal(game.readOnly, true);
    game.focus(2);
    game.ask();
  }
  const game = session(0, valid, () => {});
  assert.equal(game.readOnly, false);
  assert.equal(game.state.time, game.result.marks.at(-1));
});
