import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scenario } from '../../public/journey/thirty/dispatch/scenarios.js';
import {
  advance, actions, available, clock, initial, issues, preview, replay, result, served, timetable
} from '../../public/journey/thirty/dispatch/engine.js';
import { guide, solve } from '../../public/journey/thirty/dispatch/planner.js';
import { compare, metrics, timeline, gapIssue } from '../../public/journey/thirty/dispatch/analysis.js';
import { fresh, edit, fork, restore, history, stateAt } from '../../public/journey/thirty/dispatch/journal.js';
import { lesson, follow } from '../../public/journey/thirty/dispatch/training.js';

// Independent reference orders use G for immediate departure, H and W
// for the two hold lengths, S for signal priority and B for both.
const orders = [
  ['GHGG', 'GWGG'],
  ['HHWWH', 'GHWWH'],
  ['GBGGW', 'GBGGW'],
  ['GSGSHH', 'SGGSHH'],
  ['GGWSHH', 'SHWSHH'],
  ['HBSHGGH', 'GBSHGGH'],
  ['BGGGGGB', 'SGGGGGB'],
  ['GSHGSHHH', 'SSHGSHHH']
];

function validateModel(scene) {
  assert.equal(scene.stops.length, 4);
  assert.equal(scene.base.length, 3);
  assert.equal(scene.queues.length, 3);
  assert.ok(scene.base[1] > 1);
  for (const [i, queue] of scene.passengers.entries()) {
    let last = 0;
    for (const rider of queue) {
      assert.ok(rider.tick >= last);
      assert.ok(rider.to > i && rider.to <= 3);
      last = rider.tick;
    }
  }
}

function verifyService(scene, state, key) {
  const trip = timeline(scene, state, key);
  const { next, bus } = trip;
  assert.ok(next.tokens >= 0);
  assert.equal(next.bus, state.bus + 1);
  assert.equal(next.delay - state.delay, Math.max(0, next.stamps[3] - bus.due));
  assert.ok(next.wait >= state.wait);
  assert.ok(next.totalWait >= state.totalWait);
  let riders = 0;
  for (const stop of trip.stops) {
    const i = stop.stop;
    assert.equal(stop.time, next.stamps[i]);
    assert.ok(stop.time > state.stamps[i]);
    assert.ok(stop.arrival <= stop.time);
    if (i) assert.equal(stop.arrival, trip.stops[i - 1].depart + trip.stops[i - 1].transit);
    assert.equal(stop.dwell, Number(stop.boarded >= scene.crowd));
    riders -= stop.alight;
    assert.ok(riders >= 0);
    riders += stop.boarded;
    assert.equal(riders, stop.riders);
    assert.ok(riders <= bus.seats);
    if (i === 3) continue;
    const groups = trip.groups[i];
    assert.equal(groups.reduce((n, g) => n + g.boarded, 0), stop.boarded);
    assert.equal(groups.reduce((n, g) => n + g.left, 0), stop.left);
    for (const group of groups) {
      assert.equal(group.later, group.tick > stop.time);
      if (group.later) assert.equal(group.boarded, 0);
      else assert.equal(group.boarded + group.left, group.remaining);
    }
    assert.equal(next.served[i] - state.served[i], stop.boarded);
    if (stop.left) assert.equal(stop.riders, bus.seats);
  }
  assert.equal(riders, 0);
  return next;
}

for (let level = 0; level < orders.length; level++) {
  for (const hold of [false, true]) {
    const scene = scenario(level, hold);
    test(scene.title[1] + (hold ? ' with a 30 second hold' : ' on time'), () => {
      validateModel(scene);
      const route = [...orders[level][Number(hold)]].map(id => actions['GHWSB'.indexOf(id)].key);
      let log = fresh(scene);
      let state = initial(scene);
      for (const cmd of route) {
        const next = verifyService(scene, state, cmd);
        log = edit(scene, log, cmd);
        const saved = restore(scene, JSON.parse(JSON.stringify(log)));
        assert.deepEqual(history(scene, saved).state, next);
        assert.deepEqual(stateAt(scene, history(scene, log), log.cursor - 1), state);
        state = next;
      }
      assert.deepEqual(issues(scene, state), []);
      assert.deepEqual(result(scene, state), { moves: scene.fleet.length, seconds: state.delay * 30 });
      assert.equal(served(state), scene.total);
      assert.equal(available(scene, state).length, 0);
      assert.equal(advance(scene, state, 'go'), null);
      const plan = solve(scene);
      assert.deepEqual(plan.state, replay(scene, plan.commands).state);
      assert.ok(plan.state.delay <= state.delay);
      assert.deepEqual(solve(scene, plan.state).commands, []);
      assert.equal(result(scene, replay(scene, scene.fleet.map(() => 'go')).state), null);
      const comparison = compare(scene, route);
      assert.equal(comparison.differences[0].ready, hold ? 1 : -1);
      assert.deepEqual(comparison.actual.state, state);
      assert.equal(comparison.differences.length, state.bus);
      assert.ok(JSON.stringify(log).length < 16384);
    });
  }
}

test('FIFO batches split at capacity and riders leave before new boarding', () => {
  const scene = {
    ...scenario(0), fleet: [[0, 2], [3, 4]], crowd: 2,
    queues: [[[0, 3, 1]], [[3, 3, 2]], [[6, 1, 3]]],
    passengers: [
      Array(3).fill({ tick: 0, to: 1 }),
      Array(3).fill({ tick: 3, to: 2 }),
      [{ tick: 6, to: 3 }]
    ], total: 7
  };
  const trip = timeline(scene, initial(scene), 'go');
  assert.deepEqual(trip.stops.map(s => s.time), [0, 3, 6, 8]);
  assert.deepEqual(trip.stops.map(s => s.alight), [0, 2, 2, 1]);
  assert.deepEqual(trip.stops.map(s => s.boarded), [2, 2, 1, 0]);
  assert.deepEqual(trip.stops.map(s => s.left), [1, 1, 0, 0]);
  const next = timeline(scene, trip.next, 'go');
  assert.equal(next.groups[0][0].remaining, 1);
  assert.equal(next.groups[1][0].boarded, 1);
  assert.equal(served(next.next), 7);
  assert.equal(next.next.wait, 3);
  assert.equal(next.next.crowded, 2);
});

test('a later rider cannot enter during dwell after the doors close', () => {
  const scene = scenario(0);
  const trip = preview({ ...scene, crowd: 3 }, initial(scene), 'go');
  assert.equal(trip.stops[0].dwell, 1);
  assert.equal(trip.stops[0].boarded, 3);
  assert.equal(trip.next.served[0], 3);
  assert.equal(scene.passengers[0][3].tick, 1);
});

test('a later bus cannot overtake even with priority and seats never travel backwards', () => {
  const scene = { ...scenario(2), fleet: [[0, 10, 0, 4], [1, 11]] };
  const lead = advance(scene, initial(scene), 'wait');
  const follower = preview(scene, lead, 'signal');
  assert.ok(follower.stops.some(stop => stop.time > stop.arrival));
  for (const stop of follower.stops) assert.ok(stop.gap >= 1);
  assert.equal(follower.next.tokens, 0);
  assert.equal(follower.stops[1].transit, scene.base[1] - 1);
});

test('queue, lateness and gap limits are inclusive, and a final empty queue is mandatory', () => {
  const scene = scenario(0);
  const edge = {
    ...initial(scene), shortest: scene.gap[0], longest: scene.gap[1], delay: scene.budget, wait: scene.wait
  };
  assert.deepEqual(issues(scene, edge), []);
  assert.equal(result(scene, edge), null);
  assert.equal(gapIssue(scene, null), '');
  assert.equal(gapIssue(scene, scene.gap[0]), '');
  assert.equal(gapIssue(scene, scene.gap[1]), '');
  assert.deepEqual(issues(scene, {
    ...edge, shortest: 1, longest: 10, delay: 30, wait: 40, bus: scene.fleet.length
  }), ['close', 'far', 'slow', 'late', 'left']);
});

test('the terminal clock wraps at midnight and planned departure offsets do not move due times', () => {
  const scene = scenario(7);
  assert.equal(clock(scene, 17), '23:59:30');
  assert.equal(clock(scene, 18), '00:00:00');
  assert.equal(clock(scene, 19), '00:00:30');
  const held = scenario(7, true);
  assert.equal(timetable(held, 0).ready - timetable(scene, 0).ready, 1);
  assert.equal(timetable(held, 0).due, timetable(scene, 0).due);
  assert.deepEqual(timetable(scene, 1), timetable(held, 1));
});

test('signal passes cannot be reused, including past the save cursor', () => {
  const scene = scenario(2);
  const base = fresh(scene);
  const once = edit(scene, base, 'signal');
  assert.equal(edit(scene, once, 'both'), once);
  assert.equal(edit(scene, base, 'unknown'), base);
  assert.equal(restore(scene, { ...once, commands: ['signal', 'both'] }), null);
  assert.equal(replay(scene, ['signal', 'signal']), null);
  assert.equal(compare(scene, ['bogus']), null);
  assert.equal(restore(scenario(2, true), once), null);
  for (const change of [
    { v: 2 }, { level: 0 }, { commands: ['go', 0] }, { commands: 'go' },
    { cursor: -1 }, { cursor: .5 }, { cursor: 2 }, { commands: Array(50).fill('go') }
  ]) assert.equal(restore(scene, { ...once, ...change }), null);
  assert.deepEqual(restore(scene, { ...once, delay: 0, tokens: 999 }), once);
});

test('a failed schedule can rewind to the last solvable turn and branch without corrupting redo', () => {
  const scene = scenario(0);
  const log = scene.fleet.reduce(j => edit(scene, j, 'go'), fresh(scene));
  const current = history(scene, log);
  assert.equal(solve(scene, current.state), null);
  const hint = guide(scene, current);
  assert.equal(hint.undo, 3);
  const restored = fork(scene, log, log.cursor - hint.undo);
  const replayed = restore(scene, JSON.parse(JSON.stringify(restored)));
  assert.deepEqual(replayed.commands, log.commands);
  assert.equal(edit(scene, replayed, 'redo').cursor, 2);
  const corrected = edit(scene, restored, 'hold');
  assert.deepEqual(corrected.commands, ['go', 'hold']);
  assert.equal(edit(scene, corrected, 'redo'), corrected);
  const fixed = hint.commands.reduce((saved, key) => edit(scene, saved, key), restored);
  assert.ok(result(scene, history(scene, fixed).state));
  assert.equal(fork(scene, fixed, -1), fixed);
  assert.equal(fork(scene, fixed, 1.5), fixed);
});

test('comparison is symmetric and uses the same decisions on both clocks', () => {
  const orders = ['go', 'hold', 'go', 'go'];
  const a = compare(scenario(0), orders);
  const b = compare(scenario(0, true), orders);
  assert.deepEqual(a.actual, b.other);
  assert.deepEqual(b.actual, a.other);
  assert.equal(a.delay + b.delay, 0);
  assert.equal(a.boarded + b.boarded, 0);
  assert.equal(a.totalWait + b.totalWait, 0);
  assert.ok(a.alternateIssues.includes('close'));
  assert.equal(metrics(scenario(0), initial(scenario(0))).meanWait, null);
});

test('the optimiser matches exhaustive enumeration for the short shifts', () => {
  for (const scene of [scenario(0), scenario(1, true), scenario(2)]) {
    const scores = [];
    function walk(state) {
      if (result(scene, state)) scores.push([state.delay, state.totalWait, -state.tokens]);
      for (const choice of available(scene, state)) walk(advance(scene, state, choice.key));
    }
    walk(initial(scene));
    const best = scores.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])[0];
    const { state } = solve(scene);
    assert.deepEqual([state.delay, state.totalWait, -state.tokens], best);
  }
});

test('both practice scripts replay forward and backwards without touching campaign progress', () => {
  const original = fresh(scenario(6, true));
  for (const course of [0, 1]) {
    let frame = lesson(course);
    while (frame.expected) {
      assert.equal(follow(frame, 'invalid'), frame);
      const before = frame;
      frame = follow(frame, frame.expected);
      assert.deepEqual(follow(frame, 'previous'), before);
    }
    assert.ok(result(frame.scene, frame.record.state));
    assert.deepEqual(follow(frame, 'repeat'), lesson(course));
    assert.equal(follow(frame, 'next-course').course, 1 - course);
  }
  assert.deepEqual(original, fresh(scenario(6, true)));
  assert.throws(() => lesson(9), RangeError);
});
