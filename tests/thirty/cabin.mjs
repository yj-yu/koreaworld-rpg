import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sceneAt } from '../../public/journey/thirty/cabin/scenes.js';
import { x, y, width, occupied, footprint, pathfinder, gate } from '../../public/journey/thirty/cabin/floor.js';
import { choices, initial, replay, inspect, result } from '../../public/journey/thirty/cabin/engine.js';
import { fastest, guide } from '../../public/journey/thirty/cabin/solver.js';
import { fresh, edit, read, restore } from '../../public/journey/thirty/cabin/progress.js';
import { practice } from '../../public/journey/thirty/cabin/tutorial.js';

const doorTimes = [
  [18, 26], [31, 45], [33, 39], [40, 54],
  [39, 45], [54, 60], [57, 63], [62, 72]
];

function verifyPath(scene, state, move) {
  const { group, path, event, command } = move;
  const doorway = gate(command.door, group.size);
  assert.equal(path[0], event.board ? doorway : command.place);
  assert.equal(path.at(-1), event.board ? command.place : doorway);
  assert.equal(move.duration, path.length - 1 + 2 * group.size);
  const blocked = occupied(scene, state, event.id);
  for (let i = 0; i < path.length; i++) {
    const cell = path[i];
    assert.ok(x(cell) + group.size <= width);
    assert.equal(footprint(cell, group.size) & blocked, 0);
    if (i > 0 && i < path.length - 1) assert.ok(y(cell) === 1 || y(cell) === 2);
    if (!i) continue;
    const previous = path[i - 1];
    assert.equal(Math.abs(x(cell) - x(previous)) + Math.abs(y(cell) - y(previous)), 1);
  }
}

function verifyScene(scene) {
  const boarded = new Set(), exited = new Set();
  let location = -1;
  for (const event of scene.events) {
    assert.ok(event.stop >= location);
    location = event.stop;
    if (event.board) {
      assert.ok(!boarded.has(event.id));
      boarded.add(event.id);
    } else {
      assert.ok(boarded.has(event.id) && !exited.has(event.id));
      exited.add(event.id);
    }
  }
  assert.equal(boarded.size, scene.groups.length);
  assert.deepEqual(exited, boarded);
  assert.equal(scene.groups.filter(g => g.extra).length, Number(scene.hold));
  for (const g of scene.groups) {
    if (g.role === 'wheel' || g.role === 'pram') assert.deepEqual(g.places, [0, 4]);
    else assert.ok(g.places.every(p => ![0, 1, 4, 5].includes(p)));
  }
}

for (let level = 0; level < doorTimes.length; level++) {
  for (const hold of [false, true]) {
    const scene = sceneAt(level, hold);
    test(scene.title[1] + (hold ? ' with late riders' : ' on time'), () => {
      verifyScene(scene);
      const solution = fastest(scene);
      assert.equal(solution.seconds, doorTimes[level][Number(hold)]);
      assert.ok(solution.seconds <= scene.target);
      let state = initial(scene);
      let record = fresh(scene);
      for (const cmd of solution.commands) {
        const move = inspect(scene, state, cmd);
        assert.ok(move.next);
        verifyPath(scene, state, move);
        state = move.next;
        record = edit(scene, record, cmd);
        const copy = restore(scene, JSON.parse(JSON.stringify(record)));
        assert.deepEqual(read(scene, copy).state, state);
      }
      assert.deepEqual(state.places, scene.groups.map(() => -1));
      assert.equal(state.elapsed, solution.seconds);
      assert.deepEqual(result(scene, state), {
        moves: scene.groups.length * 2, seconds: state.elapsed + (hold ? 30 : 0)
      });
      assert.equal(choices(scene, state).length, 0);
      assert.equal(inspect(scene, state, solution.commands[0]).blocked, 'done');
      assert.ok(JSON.stringify(record).length < 16384);
    });
  }
}

test('a narrow gap works for a single piece, but not a two-space piece', () => {
  const path = pathfinder();
  const walls = footprint(8, 1) | footprint(15, 1);
  assert.ok(path(12, 18, 1, walls));
  assert.equal(path(12, 4, 2, walls), null);
  assert.ok(path(12, 4, 2, 0));
  assert.equal(path(12, 4, 2, walls), null);
  assert.equal(path(12, 4, 2, footprint(5, 1)), null);
});

test('riders cannot take a reserved bay or exit via a closed door', () => {
  const scene = sceneAt(0), state = initial(scene);
  assert.equal(inspect(scene, state, { door: 'F', place: 0 }).blocked, 'place');
  assert.equal(inspect(scene, state, { door: 'R', place: 18 }).blocked, 'door');
  const first = inspect(scene, state, { door: 'F', place: 18 }).next;
  assert.equal(inspect(scene, first, { door: 'R', place: 18 }).blocked, 'taken');
  const second = inspect(scene, first, { door: 'R', place: 23 }).next;
  assert.equal(inspect(scene, second, { door: 'F', place: 23 }).blocked, 'wrong');
  assert.equal(inspect(scene, second, { door: 'R', place: 18 }).blocked, 'door');
  const third = inspect(scene, second, { door: 'F', place: 18 }).next;
  assert.ok(inspect(scene, third, { door: 'F', place: 18 }).next);
});

test('a single rider can block a pair by occupying its second seat', () => {
  const scene = sceneAt(1);
  const state = replay(scene, [{ door: 'F', place: 19 }]).state;
  assert.equal(inspect(scene, state, { door: 'F', place: 18 }).blocked, 'taken');
});

test('guidance rewinds the smallest number of commands after a spatial trap or a time overrun', () => {
  for (const [level, door, place] of [[6, 'R', 19], [0, 'F', 2]]) {
    const scene = sceneAt(level);
    const record = replay(scene, [{ door, place }]);
    const tail = fastest(scene, record.state);
    if (level === 6) assert.equal(tail, null);
    else assert.ok(tail.seconds + record.state.elapsed > scene.target);
    const advice = guide(scene, record);
    assert.equal(advice.undo, 1);
    assert.ok(result(scene, replay(scene, advice.commands).state));
  }
});

test('all riders leaving does not count as success when the door time is exceeded', () => {
  const scene = sceneAt(0);
  const route = fastest(scene).commands;
  const state = replay(scene, route).state;
  assert.equal(result({ ...scene, target: state.elapsed - 1 }, state), null);
  assert.equal(result({ ...scene, target: state.elapsed }, state).seconds, state.elapsed);
});

test('history validates redo positions, doors and clocks, discarding untrusted totals', () => {
  const scene = sceneAt(0);
  const first = { door: 'F', place: 18 };
  const log = edit(scene, fresh(scene), first);
  assert.equal(restore(sceneAt(0, true), log), null);
  for (const extra of [
    { v: 3 }, { level: 2 }, { cursor: 2 }, { cursor: -.5 }, { commands: [{}] },
    { commands: [first, { door: 'R', place: 18 }] }, { commands: [first, first] },
    { commands: [null] }, { commands: Array(15).fill(first) }
  ]) assert.equal(restore(scene, { ...log, ...extra }), null);
  const back = edit(scene, log, 'undo');
  assert.deepEqual(edit(scene, restore(scene, back), 'redo'), log);
  const branch = edit(scene, back, { door: 'F', place: 19 });
  assert.equal(branch.commands.length, 1);
  assert.equal(branch.commands[0].place, 19);
  assert.deepEqual(restore(scene, { ...branch, elapsed: 0 }), branch);
});

test('the complete walk-through follows legal paths without changing the main route', () => {
  const scene = sceneAt(7, true), save = fresh(scene);
  const expected = ['cell-18', 'go', 'cell-23', 'go', 'go', 'cell-18', 'go', 'go', 'door-F', 'go'];
  expected.forEach((key, index) => {
    const frame = practice(index);
    assert.equal(frame.expected, key);
    verifyPath(frame.scene, frame.record.state, frame.move);
    if (key === 'go') assert.deepEqual(frame.move.next, practice(index + 1).record.state);
  });
  const end = practice(expected.length);
  assert.deepEqual(result(end.scene, end.record.state), { moves: 6, seconds: 18 });
  assert.deepEqual(save, fresh(scene));
});
