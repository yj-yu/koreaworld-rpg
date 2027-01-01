import test from 'node:test';
import assert from 'node:assert/strict';
import { candidate, floor, footprint, inspect, survey, trace } from '../../../public/journey/moving-day/home/floor.js';
import { rooms } from '../../../public/journey/moving-day/home/rooms.js';
import { session } from '../../../public/journey/moving-day/home/session.js';

const square = { w: 1, h: 1 };
const chair = { w: 2, h: 1 };
const stage = (rows, items, wishes = []) => ({ plan: floor(rows), items, wishes });
const noop = () => {};

test('floor plans reject unknown symbols, ragged rows and ambiguous entries', () => {
  for (const rows of [['E..', '..'], ['..', '..'], ['E.E'], ['E.a']]) {
    assert.throws(() => floor(rows), RangeError);
  }
});

test('rotations keep the NW anchor and orient usable faces independently of dimensions', () => {
  const plan = floor(['E...', '....', '....', '....']);
  const expected = [
    [[5, 6], [9, 10], [1, 2]],
    [[5, 9], [4, 8], [6, 10]],
    [[5, 6], [1, 2], [9, 10]],
    [[5, 9], [6, 10], [4, 8]]
  ];
  expected.forEach(([tiles, front, rear], turn) => {
    const part = footprint(plan, chair, 5, turn);
    assert.deepEqual(part.tiles, tiles);
    assert.deepEqual(part.front, front);
    assert.deepEqual(part.rear, rear);
  });
});

test('placement cannot wrap, leave the room, face the wall, or cover a doorway', () => {
  const plan = floor(['E.D.', 'B#..', '....']);
  for (const tile of [0, 2, 4]) assert.equal(footprint(plan, square, tile, 0).error, 'door');
  assert.equal(footprint(plan, square, 5, 0).error, 'wall');
  assert.equal(footprint(plan, chair, 3, 0).error, 'outside');
  assert.equal(footprint(plan, square, 1, 0).error, 'front');
  assert.equal(footprint(plan, square, 1, 2).error, 'front');
  for (const n of [1.5, -1, Infinity, '3', null, 30]) {
    assert.equal(footprint(plan, square, n, 0).error, 'outside');
    assert.equal(footprint(plan, square, 1, n).error, 'outside');
  }
});

test('flood rejects disconnected doors including diagonal gaps and isolated furniture fronts', () => {
  const corridor = stage(['E.D.B'], [square]);
  assert.deepEqual(inspect(corridor, [[1, 1]]), { error: 'blocked', door: 2 });
  assert.deepEqual(inspect(corridor, [[3, 3]]), { error: 'blocked', door: 4 });
  const diagonal = stage(['E#', '#D'], []);
  assert.equal(inspect(diagonal, []).error, 'blocked');
  const broken = stage(['E...'], [square]);
  assert.deepEqual(inspect(broken, [[1, 3]]), { error: 'access', affected: 0 });
});

test('shortest paths do not wrap at the right edge or pass through occupied cells', () => {
  const room = stage(['..E', '.#.', '...'], [square]);
  const view = inspect(room, [[0, 0]]);
  assert.deepEqual(trace(view.previous, view.parts[0].stop), [2, 5, 8, 7, 6, 3]);
  assert.deepEqual(trace(view.previous, 4), []);
  assert.deepEqual(trace(view.previous, 0), []);
  assert.deepEqual(trace(view.previous, room.plan.entry), [2]);
});

test('a replacement is atomic and reports the conflicting item regardless of inventory order', () => {
  const room = stage(['.....', '.....', 'E....'], [chair, chair]);
  const original = [[0, 0], [3, 0]];
  assert.equal(candidate(room, original, 0, 2, 0).affected, 1);
  assert.equal(candidate(room, original, 1, 1, 0).affected, 0);
  assert.equal(candidate(room, original, 0, 1, 0).view.count, 2);
  assert.equal(candidate(room, original, 0, -1, 0).view.count, 1);
  assert.equal(candidate(room, original, 0, 0, 0).error, 'unchanged');
  assert.equal(candidate(room, original, 7, 0, 0).error, 'unknown');
  assert.deepEqual(original, [[0, 0], [3, 0]]);
});

test('requests distinguish occupied window and socket tiles, whole back support, shade and proximity', () => {
  const room = stage(['.W.S.', '.....', 'E....'], [chair, square, square], [
    ['wall', 0], ['sun', 0], ['power', 1], ['shade', 0], ['door', 2],
    ['apart', 0, 1], ['touch', 0, 1]
  ]);
  assert.deepEqual(survey(room, [[0, 0], [3, 0], [11, 2]]).checks, [true, true, true, false, true, false, false]);
  assert.deepEqual(survey(room, [[5, 0], null, null]).checks, [false, false, null, true, null, null, null]);
});

test('facing requests need opposite fronts and an unobstructed line of sight', () => {
  const room = stage(['.....', '.....', 'E....'], [square, square, square], [['across', 0, 1]]);
  assert.equal(survey(room, [[0, 3], [4, 1], null]).complete, false);
  assert.equal(survey(room, [[0, 3], [4, 1], [2, 0]]).complete, false);
  assert.equal(survey(room, [[0, 3], [4, 1], [7, 0]]).complete, true);
  assert.equal(survey(room, [[0, 3], [4, 0], [7, 0]]).complete, false);
});

test('replay, undo, branch and recover without overwriting rejected actions', () => {
  let data;
  const game = session(rooms[0], 0, null, next => { data = structuredClone(next); });
  assert.equal(game.place(0, 4, 0).error, 'outside');
  assert.equal(data, undefined);
  game.place(0, 0, 0);
  game.place(1, 4, 0);
  game.undo();
  assert.equal(game.moves, 2);
  assert.equal(game.view.count, 1);
  const resumed = session(rooms[0], 0, data, noop);
  resumed.redo();
  assert.equal(resumed.view.count, 2);
  resumed.undo();
  resumed.place(1, 3, 0);
  assert.equal(resumed.canRedo, false);
  resumed.reset();
  assert.equal(resumed.view.count, 0);
  resumed.undo();
  assert.equal(resumed.view.count, 2);
});

test('malformed saves, unsupported schemas and illegal frames never leak into state', () => {
  const valid = { level: 0, v: 1, frames: [[[0, 0], null, null, null]], cursor: 0, moves: 1 };
  for (const patch of [
    { v: 2 }, { moves: -3 }, { moves: 0 }, { moves: '1' }, { cursor: 9 }, { cursor: -1 },
    { level: 2 }, { frames: [] }, { frames: [null] }, { frames: [valid.frames[0], []] },
    { frames: [[[0, 9], null, null, null]] }, { frames: [[{}, null, null, null]] },
    { frames: [[[0, 0], [0, 2], null, null]] }, { frames: Array(33).fill(valid.frames[0]) }
  ]) {
    const game = session(rooms[0], 0, { ...valid, ...patch }, noop);
    assert.equal(game.moves, 0);
    assert.equal(game.view.count, 0);
  }
});

test('bounded history fits campaign drafts, preserves a real undo and prevents score underflow', () => {
  let saved;
  const game = session(rooms[0], 0, null, raw => { saved = JSON.stringify(raw); });
  for (let i = 0; i < 80; i++) game.place(0, i % 2, 0);
  assert.ok(saved.length < 32768);
  assert.equal(JSON.parse(saved).frames.length, 32);
  const restored = session(rooms[0], 0, JSON.parse(saved), noop);
  assert.equal(restored.moves, 80);
  restored.undo();
  assert.deepEqual(restored.board[0], [0, 0]);
  for (let n = 0; n < 8 && !restored.result; n++) {
    const { i, tile, turn } = restored.hint();
    restored.place(i, tile, turn);
  }
  assert.equal(restored.result.score, 60);
});
