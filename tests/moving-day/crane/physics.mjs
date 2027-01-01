import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sceneAt } from '../../../public/journey/moving-day/crane/scenes.js';
import {
  advance, collision, initial, position, outcome, requirements, trace,
  maxBeats, offset, speed, tolerance, speedLimit, wind
} from '../../../public/journey/moving-day/crane/physics.js';
import { search } from '../../../public/journey/moving-day/crane/planner.js';
import { append, empty, read, replay, seek } from '../../../public/journey/moving-day/crane/history.js';

const calm = sceneAt(0);

function run(scene, state, commands) {
  for (const key of commands) {
    const move = advance(scene, state, key);
    assert.ok(move.next, key + ' blocked by ' + move.blocked);
    state = move.next;
  }
  return state;
}

test('no input at equilibrium in still air causes no drift', () => {
  const state = run(calm, initial(calm), Array(maxBeats).fill('wait'));
  assert.deepEqual(state, { ...initial(calm), beat: maxBeats });
  assert.equal(advance(calm, state, 'wait').blocked, 'limit');
  assert.equal(search(calm, state), null);
});

test('mirror inputs yield mirror swing and damping dissipates motion', () => {
  const start = { ...initial(calm), x: 5 };
  const left = run(calm, start, ['left']);
  const right = run(calm, start, ['right']);
  assert.equal(left.angle, -right.angle);
  assert.equal(left.omega, -right.omega);
  assert.ok(right.angle < 0);
  const rest = run(calm, left, Array(24).fill('wait'));
  assert.ok(speed(rest) < speed(left) / 100);
  assert.ok(Math.abs(rest.angle) < Math.abs(left.angle) / 100);
});

test('reeling changes the swing response, individual beats sample wind periodically', () => {
  const state = run(calm, initial(calm), ['right']);
  const short = advance(calm, state, 'up').next;
  const long = advance(calm, state, 'down').next;
  assert.notEqual(short.angle, long.angle);
  assert.notEqual(short.omega, long.omega);
  const scene = sceneAt(7);
  assert.equal(wind(scene, 1), wind(scene, scene.gust.length + 1));
  assert.notEqual(wind(scene, 0), wind(scene, 1));
});

test('guide traces stop at first contact without consuming a turn', () => {
  const scene = sceneAt(6);
  const state = initial(scene);
  const move = trace(scene, state, 'right');
  assert.equal(move.blocked, 'stack');
  assert.ok(move.frames.length > 2 && move.frames.length < 17);
  assert.deepEqual(move.frames.at(-1), move.impact);
  assert.equal(collision(scene, ...move.impact), 'stack');
  assert.deepEqual(state, initial(scene));
  assert.equal(collision(scene, .2, 3), 'edge');
});

test('stack corners use radial clearance, not a square bounding box', () => {
  const scene = { ...calm, stacks: [[4, 3, 2]] };
  assert.equal(collision(scene, 2.6, 2.6), null);
  assert.equal(collision(scene, 2.8, 2.8), 'stack');
  assert.equal(collision(scene, 4, 6), 'stack');
});

test('rail, rope, trim and unknown commands have distinct failures', () => {
  const start = initial(calm);
  assert.equal(advance(calm, { ...start, x: 1 }, 'left').blocked, 'rail');
  assert.equal(advance(calm, { ...start, x: 10 }, 'right').blocked, 'rail');
  assert.equal(advance(calm, { ...start, length: 2 }, 'up').blocked, 'rope');
  assert.equal(advance(calm, { ...start, length: 6 }, 'down').blocked, 'rope');
  assert.equal(advance(calm, { ...start, trim: -2 }, 'minus').blocked, 'weight');
  assert.equal(advance(calm, { ...start, trim: 2 }, 'plus').blocked, 'weight');
  assert.equal(advance(calm, start, 'constructor').blocked, 'invalid');
});

test('matching the rail alone is insufficient to land', () => {
  const state = { ...initial(calm), x: calm.to[0], beat: calm.target + 2 };
  assert.deepEqual(outcome(calm, state), { score: 96, moves: state.beat });
  assert.equal(advance(calm, state, 'left').blocked, 'done');
  for (const difference of [{ angle: .25 }, { omega: 1 }, { trim: 1 }, { length: 3 }]) {
    assert.equal(outcome(calm, { ...state, ...difference }), null);
  }
  assert.equal(outcome(calm, { ...state, beat: 96 }).score, 40);
});

test('short manual route lands a bakery ornament without an active plan', () => {
  const winner = run(calm, initial(calm), ['right', 'right', 'right', 'right', 'up', 'down']);
  assert.deepEqual(outcome(calm, winner), { score: 100, moves: 6 });
});

test('history replays redo after reload and discards it after changing the route', () => {
  const log = append(append(empty(calm), 'right'), 'up');
  const saved = read(calm, JSON.parse(JSON.stringify(seek(log, -1))));
  assert.deepEqual(replay(calm, seek(saved, 1)), replay(calm, log));
  assert.deepEqual(append(saved, 'wait').actions, ['right', 'wait']);
  assert.equal(seek(saved, -10).cursor, 0);
  assert.equal(seek(saved, 10).cursor, 2);
});

test('reject impossible, excessively long or incompatible redo histories', () => {
  for (const patch of [
    { v: 9 }, { level: 1 }, { actions: ['left', 'left'] }, { actions: ['unknown'] },
    { cursor: 1 }, { cursor: -.5 }, { actions: Array(maxBeats + 1).fill('wait') }
  ]) assert.equal(read(calm, { ...empty(calm), ...patch }), null);
  assert.deepEqual(read(calm, { ...empty(calm), score: 100, trim: 7 }), empty(calm));
});

for (let level = 0; level < 8; level++) {
  const scene = sceneAt(level);
  test(scene.name[1] + ' has a collision-free solution within the target', () => {
    let state = initial(scene);
    const route = search(scene, state);
    assert.ok(route && route.length <= scene.target);
    let record = empty(scene);
    for (const key of route) {
      const move = trace(scene, state, key);
      assert.ok(move.next);
      assert.deepEqual(move.frames[0], position(state));
      assert.deepEqual(move.frames.at(-1), position(move.next));
      for (const point of move.frames) assert.equal(collision(scene, ...point), null);
      state = move.next;
      record = append(record, key);
      const restored = read(scene, JSON.parse(JSON.stringify(record)));
      assert.deepEqual(replay(scene, restored), state);
    }
    const [x, y] = position(state);
    assert.ok(Math.abs(x - scene.to[0]) <= tolerance && Math.abs(y - scene.to[1]) <= tolerance);
    assert.ok(speed(state) <= speedLimit);
    assert.equal(offset(scene, state), 0);
    assert.ok(Object.values(requirements(scene, state)).every(Boolean));
    assert.deepEqual(outcome(scene, state), { score: 100, moves: route.length });
    assert.deepEqual(search(scene, state), []);
    assert.equal(read(scene, append(record, 'wait')), null);
  });
}

test('replan from a manually mistimed start with the wrong counterweight', () => {
  const scene = sceneAt(1);
  const state = run(scene, initial(scene), ['plus', 'wait']);
  const route = search(scene, state);
  assert.ok(route);
  assert.ok(outcome(scene, run(scene, state, route)));
});
