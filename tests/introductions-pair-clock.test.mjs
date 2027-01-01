import test from 'node:test';
import assert from 'node:assert/strict';
import { duets } from '../public/god/introductions/duets.js';
import { solve } from '../public/god/introductions/rendezvous.js';
import { position, intervals, moments } from '../public/god/introductions/pair-clock.js';

test('the clock changes activity exactly at a break, departure and arrival', () => {
  const state = { at: 4, time: 15, path: [
    { from: 0, to: 1, wait: 0, leave: 1, time: 4, metres: 201, ride: false, talk: 0 },
    { from: 1, to: 4, wait: 2, leave: 9, time: 15, metres: 752, ride: true, talk: 1 },
  ] };
  assert.deepEqual(intervals(state).map(s => [s.start, s.end, s.type]), [
    [0, 1, 'talk'], [1, 4, 'walk'], [4, 6, 'break'], [6, 9, 'talk'], [9, 15, 'bike'],
  ]);
  assert.equal(position(state, 0, 7).type, 'talk');
  assert.equal(position(state, 1, 7).covered, 0);
  assert.equal(position(state, 3, 7).covered, 134);
  assert.equal(position(state, 4, 7).remaining, 2);
  assert.equal(position(state, 6, 7).talk, 1);
  assert.equal(position(state, 12, 7).covered, 376);
  assert.equal(position(state, 14, 7).remaining, 1);
  assert.equal(position(state, 15, 7).type, 'paused');
  assert.deepEqual(position(state, 18, 4), { type: 'arrived', at: 4, elapsed: 3 });
});

test('no appointments means only the opening and closing ticks are needed', () => {
  const empty = { time: 0, at: 0, path: [] };
  const stage = duets[0];
  assert.deepEqual(moments(stage, [empty, empty]), [0, stage.open, stage.close]);
  assert.equal(position(empty, 0, 7).type, 'paused');
});

test('each minute belongs to exactly one interval and every transition can be selected', () => {
  for (const stage of duets) {
    const { states } = solve(stage).repair;
    const times = moments(stage, states);
    assert.deepEqual(times, [...new Set(times)].sort((a, b) => a - b));
    for (const state of states) {
      const timeline = intervals(state);
      assert.ok(times.includes(state.time + stage.tolerance));
      for (const interval of timeline) {
        assert.ok(times.includes(interval.start));
        assert.ok(times.includes(interval.end));
        assert.ok(interval.start < interval.end);
      }
      for (let t = 0; t < state.time; t++) {
        const active = timeline.filter(s => s.start <= t && t < s.end);
        assert.equal(active.length, 1);
        const p = position(state, t, stage.target);
        assert.equal(p.type, active[0].type);
        if (p.covered != null) assert.ok(p.covered >= 0 && p.covered < p.metres);
      }
      assert.equal(position(state, state.time, stage.target).type, 'arrived');
    }
  }
});
