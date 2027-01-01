import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shift, slot, clock } from '../../public/journey/thirty/depot/shifts.js';
import {
  initial, inspect, interval, options, result, replay, idle, sessions
} from '../../public/journey/thirty/depot/engine.js';
import { build, report, compare } from '../../public/journey/thirty/depot/timeline.js';
import { assign, fresh, read, restore, seek } from '../../public/journey/thirty/depot/journal.js';
import { guide, solve } from '../../public/journey/thirty/depot/solver.js';

const bestTimes = [
  [15, 15], [20, 25], [30, 30], [25, 30],
  [40, 45], [40, 40], [45, 50], [45, 50]
];

function check(scene) {
  assert.ok(scene.horizon < 31);
  assert.equal(scene.fleet[0].ready, scene.hold ? 30 : 0);
  for (const bus of scene.fleet) {
    assert.ok(bus.energy >= scene.reserve && bus.energy <= bus.capacity);
  }
  for (const [i, duty] of scene.duties.entries()) {
    assert.equal(duty.depart % slot, 0);
    assert.ok(duty.depart < duty.returnAt);
    if (i) assert.ok(duty.depart >= scene.duties[i - 1].depart);
  }
}

function verifyBooking(scene, state, cmd) {
  const turn = inspect(scene, state, cmd);
  const { bus, start, slots, port } = cmd;
  const job = scene.duties[state.turn];
  const vehicle = scene.fleet[bus];
  if (job.large) assert.ok(vehicle.large);
  if (slots) {
    assert.ok(start * slot >= state.buses[bus].ready);
    assert.ok((start + slots) * slot <= job.depart);
    const mask = interval(start, slots);
    assert.equal(scene.ports[port].closed & mask, 0);
    assert.equal(state.occupied[port] & mask, 0);
    assert.equal(turn.added + turn.waste, slots * scene.ports[port].rate);
    assert.equal(turn.next.occupied[port] & mask, mask);
  } else assert.equal(turn.added, 0);
  assert.ok(turn.after >= scene.reserve);
  assert.equal(turn.after, turn.before + turn.added - job.cost);
  assert.ok(turn.peak <= vehicle.capacity);
  assert.equal(turn.next.buses[bus].ready, job.returnAt);
  assert.equal(turn.next.duration - state.duration, slots * slot);
  return turn;
}

for (let level = 0; level < bestTimes.length; level++) {
  for (const hold of [false, true]) {
    const scene = shift(level, hold);
    test(scene.title[1] + (hold ? ' with delayed A' : ' with on-time A'), () => {
      check(scene);
      const plan = solve(scene);
      let state = initial(scene);
      let journal = fresh(scene);
      for (const command of plan.commands) {
        const turn = verifyBooking(scene, state, command);
        const before = read(scene, journal);
        const preview = build(scene, before, turn);
        assert.ok(preview.some(row => row.tiles.some(tile => tile?.planned)));
        journal = assign(scene, journal, command);
        const saved = restore(scene, JSON.parse(JSON.stringify(journal)));
        assert.deepEqual(read(scene, saved).state, turn.next);
        state = turn.next;
      }
      const record = read(scene, journal);
      assert.deepEqual(record.state, plan.state);
      assert.equal(result(scene, state).moves, scene.duties.length);
      assert.equal(result(scene, state).seconds, bestTimes[level][Number(hold)] * 60);
      const { buses, ports } = report(scene, record);
      for (const bus of buses) assert.equal(bus.energy, bus.initial + bus.charged - bus.spent);
      assert.equal(ports.reduce((n, item) => n + item.duration, 0), state.duration);
      assert.equal(buses.reduce((n, item) => n + item.charged, 0), state.imported);
      assert.equal(buses.reduce((n, item) => n + item.spent, 0), state.used);
      assert.equal(ports.reduce((n, item) => n + item.lost, 0), state.clipped);
      const rows = build(scene, record);
      assert.equal(rows.length, buses.length + ports.length);
      assert.ok(rows.every(row => row.tiles.length === scene.horizon));
      assert.equal(rows.flatMap(row => row.tiles).filter(cell => cell?.kind === 'plug').length,
        state.duration / slot);
      const other = compare(scene, record);
      assert.equal(other.extra, 0);
      assert.equal(other.other, bestTimes[level][Number(!hold)] * 60);
      assert.ok(JSON.stringify(journal).length < 16384);
      assert.equal(options(scene, state).length, 0);
    });
  }
}

test('first charge space is lost with a 30 second delay even when departures are unchanged', () => {
  const prompt = shift(0);
  const held = shift(0, true);
  const request = { bus: 0, port: 0, start: 0, slots: 1 };
  assert.ok(inspect(prompt, initial(prompt), request).next);
  assert.equal(inspect(held, initial(held), request).blocked, 'early');
  assert.equal(build(held, replay(held, []))[0].tiles[0].kind, 'late');
  assert.deepEqual(held.duties, prompt.duties);
  assert.equal(clock(held, 30), '06:00:30');
  assert.equal(clock(shift(6), 5 * slot), '00:00');
});

test('an unavailable or unsuitable bus cannot be sent, and a reserve deficit is explained', () => {
  const basic = shift(0);
  const start = initial(basic);
  assert.equal(inspect(basic, start, idle(0)).short, 1);
  const first = inspect(basic, start, idle(1)).next;
  assert.equal(inspect(basic, first, idle(1)).blocked, 'away');
  const market = shift(2);
  const current = inspect(market, initial(market), idle(2)).next;
  assert.equal(inspect(market, current, idle(0)).blocked, 'small');
  const special = { ...basic, reserve: 5 };
  assert.equal(inspect(special, initial(special), idle(0)).blocked, 'capacity');
});

test('maintenance, another booking, overlong sessions and a full battery block charging', () => {
  const scene = shift(5);
  const state = initial(scene);
  const request = { bus: 0, port: 0, start: 0, slots: 1 };
  assert.equal(inspect(scene, state, { ...request, port: 1 }).blocked, 'maintenance');
  assert.equal(inspect(scene, state, { ...request, start: 2 }).blocked, 'late');
  const used = inspect(scene, state, request).next;
  assert.equal(inspect(scene, used, { ...request, bus: 1 }).blocked, 'busy');
  const full = inspect(scene, state, { ...request, bus: 1, slots: 2 });
  assert.equal(full.blocked, 'full');
  const partial = inspect(scene, state, { ...request, bus: 1 });
  assert.equal(partial.waste, 1);
  assert.equal(partial.next.duration, slot);
  for (const patch of [
    { start: 1.5 }, { start: -1 }, { slots: 4 }, { slots: 0 },
    { bus: 4 }, { port: -2 }, { port: -1, slots: 1 }, { port: {} }
  ]) assert.equal(inspect(scene, state, { ...request, ...patch }).blocked, 'invalid');
});

test('two buses may use independent ports at the same time and both add to charging time', () => {
  const scene = shift(6);
  const commands = [{ bus: 0, port: 0, start: 0, slots: 1 }, { bus: 2, port: 1, start: 0, slots: 1 }];
  const record = replay(scene, commands);
  assert.equal(record.state.duration, 2 * slot);
  assert.deepEqual(record.state.occupied, [1, 1]);
  assert.equal(build(scene, record).filter(row => row.tiles[0]?.kind === 'plug').length, 2);
});

test('session options never offer a blocked port or an unavailable bus', () => {
  const scene = shift(7);
  const path = solve(scene).commands;
  let state = initial(scene);
  for (const command of path) {
    for (const bus of scene.fleet) {
      const list = sessions(scene, state, bus.id);
      for (const option of list) {
        const turn = inspect(scene, state, option);
        assert.ok(turn.next || turn.blocked === 'low');
      }
    }
    state = inspect(scene, state, command).next;
  }
});

test('a legal but impossible rotation can be rewound and replaced', () => {
  const scene = shift(2);
  const journal = assign(scene, fresh(scene), idle(1));
  assert.equal(solve(scene, read(scene, journal).state), null);
  const advice = guide(scene, read(scene, journal));
  assert.equal(advice.undo, 1);
  const back = seek(journal, 0);
  assert.deepEqual(seek(back, 1), journal);
  const updated = assign(scene, back, advice.commands[0]);
  assert.notDeepEqual(updated.bookings, journal.bookings);
  assert.equal(updated.bookings.length, 1);
  assert.ok(solve(scene, read(scene, updated).state));
});

test('saved rotations validate clock, bus, redo history and charge capacity', () => {
  const scene = shift(0);
  const saved = assign(scene, fresh(scene), idle(1));
  assert.equal(restore(shift(0, true), saved), null);
  for (const change of [
    { version: 2 }, { level: 1 }, { cursor: 1.5 }, { cursor: 2 }, { cursor: -1 },
    { bookings: [idle(1), idle(1)] }, { bookings: [idle(0)] },
    { bookings: [null] }, { bookings: Array(20).fill(idle(1)) }
  ]) assert.equal(restore(scene, { ...saved, ...change }), null);
  assert.deepEqual(restore(scene, { ...saved, duration: 0, score: 999 }), saved);
  assert.equal(seek(saved, -1), saved);
  assert.equal(seek(saved, 3), saved);
});

test('planner agrees with complete enumeration for short shifts on both clocks', () => {
  for (const scene of [shift(0), shift(0, true), shift(1), shift(1, true)]) {
    const costs = [];
    function walk(state) {
      if (result(scene, state)) costs.push([state.duration, state.clipped]);
      for (const option of options(scene, state)) walk(option.next);
    }
    walk(initial(scene));
    const expected = costs.sort((a, b) => a[0] - b[0] || a[1] - b[1])[0];
    const solved = solve(scene);
    assert.deepEqual([solved.state.duration, solved.state.clipped], expected);
  }
});
