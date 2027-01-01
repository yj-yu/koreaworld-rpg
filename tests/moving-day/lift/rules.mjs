import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stage } from '../../../public/journey/moving-day/lift/levels.js';
import { start, preview, pick, step } from '../../../public/journey/moving-day/lift/game.js';
import { fresh, edit, restore, replay } from '../../../public/journey/moving-day/lift/journal.js';
import { route, directions, ground } from '../../../public/journey/moving-day/lift/route.js';

const bakery = stage(0);
const night = stage(0, true);

function run(scene, ...cmds) {
  return cmds.reduce((state, cmd) => step(scene, state, cmd), start());
}

test('a missing number may still fit on the platform when the yard is full', () => {
  const scene = { ...bakery, yard: 1 };
  const state = run(scene, pick(1), 'unload', pick(2));
  assert.deepEqual(state.yard, [1]);
  assert.equal(preview(scene, state, 'unload').blocked, 'yard');
  assert.equal(preview(scene, state, pick(3)).blocked, 'order');
  assert.equal(preview(scene, state, 'shift').blocked, 'dock');
  const full = step(scene, state, pick(0));
  assert.equal(preview(scene, full, pick(3)).blocked, 'capacity');
  const down = step(scene, full, 'unload');
  assert.equal(down.delivered, 3);
  assert.deepEqual(down.yard, []);
});

test('starred cargo may ride out of order but never waits in the yard', () => {
  const starred = step(night, start(), pick(1));
  assert.equal(preview(night, starred, 'unload').blocked, 'direct');
  assert.equal(preview(night, starred, pick(3)).blocked, 'direct');
  const down = step(night, step(night, starred, pick(0)), 'unload');
  assert.equal(down.delivered, 2);
  assert.deepEqual(down.yard, []);
});

test('a route waits for a reopening and never wraps between rows', () => {
  const scene = { ...bakery, gates: [[12, 1]] };
  const path = route(scene, 0, ground(0), 12, 0);
  assert.deepEqual(path, [16, 12]);
  assert.equal(directions(16, path).get(16), '○↑');
  assert.equal(route(bakery, 0, 7, 8, 0).length, 4);
  assert.equal(preview(stage(5), start(), pick(2)).blocked, 'reach');
  assert.equal(route({ ...scene, walls: [12] }, 0, 16, 1, 0), null);
});

test('gusts affect only vertical crossings and can take two beats to clear', () => {
  const scene = { ...bakery, gusts: [[3, 1]] };
  assert.deepEqual(route(scene, 0, 16, 12, 0), [16, 16, 12]);
  assert.deepEqual(route(scene, 0, 12, 13, 0), [13]);
  assert.deepEqual(route(scene, 0, 16, 12, 2), [12]);
});

test('previewing is free and illegal actions leave the current run untouched', () => {
  const state = start();
  assert.equal(preview(bakery, state, 'unload').blocked, 'empty');
  assert.equal(preview(bakery, state, pick(0)).next.clock, 2);
  assert.throws(() => step(bakery, state, 'pick:-1'), RangeError);
  const next = step(bakery, state, pick(0));
  assert.equal(preview(bakery, next, pick(0)).blocked, 'gone');
  assert.deepEqual(state, start());
});

test('undo survives reload, a new command replaces redo, immediate bay reversal cancels', () => {
  const empty = fresh(bakery);
  const swapped = edit(bakery, empty, 'shift');
  const undone = edit(bakery, swapped, 'shift');
  assert.deepEqual(replay(bakery, undone), start());
  const loaded = restore(bakery, JSON.parse(JSON.stringify(undone)));
  assert.deepEqual(edit(bakery, loaded, 'redo'), swapped);
  const other = edit(bakery, loaded, pick(0));
  assert.deepEqual(other.commands, [pick(0)]);
  assert.deepEqual(edit(bakery, other, 'redo'), other);
});

test('damaged, incompatible and forged redo histories cannot supply a solved state', () => {
  const legal = edit(night, fresh(night), pick(1));
  assert.equal(restore(bakery, legal), null);
  for (const patch of [
    { v: 2 }, { level: 1 }, { cursor: -1 }, { cursor: 2 }, { cursor: .5 },
    { commands: [pick(1), 'unload'] }, { commands: ['shift', 'shift'] },
    { commands: [pick(1), pick(1)] }, { commands: [{}] }, { commands: Array(31) }
  ]) assert.equal(restore(night, { ...legal, ...patch }), null);
  assert.deepEqual(restore(night, { ...legal, delivered: 10, score: 100 }), legal);
});
