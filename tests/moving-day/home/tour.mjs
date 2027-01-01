import test from 'node:test';
import assert from 'node:assert/strict';
import { floor, survey } from '../../../public/journey/moving-day/home/floor.js';
import { rooms } from '../../../public/journey/moving-day/home/rooms.js';
import { maxSteps, visitSession, walkingPlan } from '../../../public/journey/moving-day/home/tour.js';
import { session } from '../../../public/journey/moving-day/home/session.js';
import { wishText } from '../../../public/journey/moving-day/home/text.js';

const noop = () => {};
function solve(game) {
  for (let step = 0; step < 2 * game.board.length && !game.result; step++) {
    const hint = game.hint();
    assert.ok(hint);
    const move = game.place(hint.i, hint.tile, hint.turn);
    assert.ok(!move.error);
  }
  assert.ok(game.result);
  assert.equal(game.hint(), null);
}

for (const [level, room] of rooms.entries()) {
  test('playable apartment and round trip / ' + room.name[1], () => {
    let saved;
    const game = session(room, level, null, value => { saved = JSON.stringify(value); });
    assert.equal(game.result, null);
    assert.equal(game.tour(), null);
    for (const rule of room.wishes) {
      for (const locale of [0, 1]) assert.doesNotMatch(wishText(room, rule, pair => pair[locale]), /undefined/);
    }
    solve(game);
    assert.equal(game.moves, room.items.length);
    assert.equal(game.result.score, 100);
    assert.equal(game.view.checks.every(Boolean), true);
    const { plan, visitor } = game.tour();
    assert.equal(visitor.active, false);
    visitor.show(true);
    const path = plan.route(visitor.state);
    assert.equal(path.length, plan.minimum);
    assert.ok(path.length > 0 && path.length < maxSteps);
    assert.equal(path.at(-1), plan.entry);
    assert.equal(visitor.walk(plan.entry), false);
    const midpoint = Math.floor(path.length / 2);
    for (const tile of path.slice(0, midpoint)) {
      assert.equal(visitor.walk(tile), true);
      assert.equal(visitor.complete, false);
    }
    const loaded = session(room, level, JSON.parse(saved), noop);
    const resumed = loaded.tour().visitor;
    assert.equal(resumed.active, true);
    assert.deepEqual(resumed.path, visitor.path);
    assert.deepEqual(resumed.state, visitor.state);
    assert.equal(plan.route(resumed.state).length, path.length - midpoint);
    for (const tile of path.slice(midpoint)) assert.equal(resumed.walk(tile), true);
    assert.equal(resumed.complete, true);
    assert.equal(resumed.record, plan.minimum);
    assert.equal(resumed.bonus, 10);
    assert.equal(loaded.result.score, 100);
    assert.equal(resumed.walk(path[0]), false);
    resumed.rewind(0);
    assert.equal(resumed.complete, false);
    assert.equal(resumed.record, plan.minimum);
    assert.equal(resumed.path.length, 0);
    assert.ok(saved.length < 32768);
  });
}

test('a hinted recovery can clear misplaced furniture and continue to an actual solution', () => {
  for (const [level, room] of rooms.entries()) {
    const game = session(room, level, null, noop);
    for (let i = room.items.length - 1; i >= 0; i--) {
      for (let tile = room.plan.cells.length - 1; tile >= 0; tile--) {
        if (!game.place(i, tile, 2).error) break;
      }
    }
    solve(game);
    const base = game.result.score;
    const { plan, visitor } = game.tour();
    for (const tile of plan.route(visitor.state)) visitor.walk(tile);
    assert.equal(game.result.score, Math.min(100, base + 10));
    game.undo();
    game.redo();
    assert.equal(game.tour().visitor.bonus, 0);
  }
});

test('priority errands ignore early visits and allow a return to the same tile', () => {
  const room = { items: [{ w: 1, h: 1 }, { w: 1, h: 1 }], wishes: [], plan: floor(['.#.', 'E..']) };
  const view = survey(room, [[0, 0], [2, 0]]);
  const plan = walkingPlan(room, 0, view);
  const start = plan.replay([]);
  assert.equal(start.mask, 0);
  assert.deepEqual(plan.route(start), [4, 5, 4, 3]);
  assert.equal(plan.replay([4, 5]).mask, 2);
  assert.equal(plan.arrived(plan.replay([4, 5, 4, 3])), true);
  assert.equal(plan.replay([4, 5, 4, 3, 4]), null);
  assert.equal(plan.replay([5]), null);
  assert.equal(plan.replay([4, 1]), null);
  assert.equal(plan.replay([0]), null);
});

test('two adjacent fronts sharing a single stop count in dependency order', () => {
  const room = { items: [{ w: 1, h: 1 }, { w: 1, h: 1 }], wishes: [], plan: floor(['...', '.E.']) };
  const plan = walkingPlan(room, 0, survey(room, [[0, 3], [2, 1]]));
  assert.deepEqual(plan.route(plan.replay([])), [1, 4]);
  const traveler = visitSession(plan, null, noop);
  traveler.walk(1);
  assert.equal(traveler.complete, false);
  assert.equal(traveler.state.mask, 3);
  traveler.walk(4);
  assert.equal(traveler.complete, true);
});

test('corrupt visit records cannot grant a bonus or inject illegal steps', () => {
  const game = session(rooms[0], 0, null, noop);
  solve(game);
  const { plan } = game.tour();
  for (const broken of [[-1], [null], ['4'], [Infinity], {}, Array(maxSteps + 1).fill(5), [plan.entry]]) {
    const visitor = visitSession(plan, { path: broken, best: broken, active: 'yes' }, noop);
    assert.equal(visitor.active, false);
    assert.deepEqual(visitor.path, []);
    assert.equal(visitor.record, null);
    assert.equal(visitor.bonus, 0);
  }
});

test('detours affect the bonus, replay retains the best verified walk', () => {
  const game = session(rooms[1], 1, null, noop);
  solve(game);
  const { plan, visitor } = game.tour();
  const path = plan.route(visitor.state);
  for (const tile of [path[0], plan.entry, ...path]) visitor.walk(tile);
  assert.equal(visitor.bonus, 8);
  visitor.rewind(0);
  for (const tile of path) visitor.walk(tile);
  assert.equal(visitor.bonus, 10);
  visitor.rewind(0);
  for (const tile of [path[0], plan.entry, ...path]) visitor.walk(tile);
  assert.equal(visitor.record, plan.minimum);
});
