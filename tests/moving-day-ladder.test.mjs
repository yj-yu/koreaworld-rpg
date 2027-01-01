import test from 'node:test';
import assert from 'node:assert/strict';
import { decode, encode, merge } from '../public/journey/save-code.js';
import { levelIds, inspect, begin, readMoves } from '../public/journey/move/record.js';
import { moveSession } from '../public/journey/move/session.js';
import { ladderPlan } from '../public/journey/move/ladder-hints.js';
import {
  LEFT, RIGHT, WAIT, SHIFT, LAST, FULL, advance, visible, firstPosition, readShift,
} from '../public/journey/move/ladder.js';

function start(level) {
  const game = moveSession(level);
  assert.ok(game.startShift());
  return game;
}

function finish(game) {
  const { plan, room } = game.state;
  for (const move of plan.solution) assert.ok(game.drop(...move).state);
  assert.ok(game.depart().state);
  for (const [id] of plan.solution.slice().reverse()) assert.ok(game.place(...room.solution[id]).state);
  return game.eat(2).state;
}

test('window constraints match the rail endpoints, clock and basket payload', () => {
  const game = start(0);
  const { site, pos } = game.state.shift;
  const [a, h, b, , , g] = site.windows;
  assert.equal(game.lift(a.bit | b.bit).error, 'sideBySide');
  assert.equal(game.lift(a.bit | g.bit).error, 'sideBySide');
  assert.equal(game.lift(a.bit | b.bit | h.bit).error, 'twoOnly');
  assert.equal(game.state.shift.pos.tick, 0);
  assert.equal(advance({ ...site, limit: 12 }, pos, a.bit | h.bit).error, 'tooHeavy');
  assert.equal(visible(site, LAST, a), 'tooFar');
  assert.equal(visible({ ...site, awnings: [3] }, 3, h), 'canopy');
  assert.equal(visible({ ...site, awnings: [3] }, 3, a), null);
  assert.equal(advance(site, { ...pos, spot: 0 }, LEFT).error, 'edge');
  assert.equal(advance(site, { ...pos, spot: LAST }, RIGHT).error, 'edge');
  assert.equal(game.lift(a.bit | h.bit).state.shift.pos.trips, 1);
  assert.equal(game.lift(h.bit).error, 'down');
  assert.equal(game.drop(0, 0).error, 'phase');
  assert.equal(game.depart().error, 'phase');
  assert.equal(game.startShift(), false);
});

test('a timed-out shift can be undone, restarted or skipped without mutating other stages', () => {
  const game = start(7);
  const { site } = game.state.shift;
  const closed = site.windows.find(w => !(w.open & 1));
  assert.equal(game.lift(closed.bit).error, 'shut');
  for (let i = 0; i < SHIFT; i++) assert.ok(game.lift(WAIT).state);
  assert.equal(game.lift(WAIT).error, 'endShift');
  assert.equal(ladderPlan(site, game.state.shift.pos), null);
  assert.ok(game.undo());
  assert.equal(game.state.shift.pos.tick, SHIFT - 1);
  assert.ok(game.endShift(true));
  assert.deepEqual(game.state.shift.pos, firstPosition(site));
  assert.equal(game.canRedo, false);
  assert.ok(game.endShift(false));
  assert.equal(game.state.stage, 'loading');
  assert.deepEqual(game.state.data, begin());
  assert.ok(game.drop(...game.state.plan.solution[0]).state);
  assert.equal(game.startShift(), false);
  assert.equal(game.endShift(true), false);
  assert.equal(game.lift(RIGHT).error, 'phase');
});

test('untrusted saves cannot skip a window, cross the pavement or append a move after the last box', () => {
  const game = start(0);
  const { site, pos } = game.state.shift;
  const path = ladderPlan(site, pos);
  const data = { ...begin(), lift: path };
  for (const lift of [null, {}, [null], [true], ['0'], [-3], [1.2], [NaN], [2 ** 32 + 1], [FULL + 1],
    [LEFT, LEFT, LEFT, LEFT], [1, 1], [...path, WAIT], Array(SHIFT + 1).fill(WAIT)]) {
    assert.equal(inspect(0, { ...data, lift }), null);
  }
  const load = game.state.plan.solution;
  assert.equal(inspect(0, { ...data, lift: path.slice(1), load }), null);
  assert.equal(inspect(0, { ...data, lift: [], delivery: [] }), null);
  assert.equal(inspect(0, { ...data, mask: FULL }), null);
  assert.ok(inspect(0, { ...data, load }));
  assert.ok(inspect(0, { ...begin(), load }));
});

test('one turn left permits the last pair but no subsequent moves', () => {
  const game = start(0);
  const { site, pos } = game.state.shift;
  const almost = { ...pos, tick: SHIFT - 1, mask: FULL ^ (1 | 128) };
  assert.deepEqual(ladderPlan(site, almost), [129]);
  assert.equal(advance(site, almost, 129).position.mask, FULL);
  assert.equal(ladderPlan(site, { ...almost, mask: 0 }), null);
});

const lengths = [6, 8, 10, 11, 11, 12, 11, 13];
for (const [level, id] of levelIds.entries()) {
  test(id + ' has a reachable shift, a shortest suffix after every move and a restorable home', async () => {
    const game = start(level);
    const { site, pos } = game.state.shift;
    const path = ladderPlan(site, pos);
    assert.equal(path.length, lengths[level]);
    assert.equal(new Set(site.windows.map(w => w.id)).size, 10);
    assert.ok(site.windows.every(w => w.mass <= site.limit));
    assert.equal(readShift(level, game.state.plan, path).done, true);
    for (const [i, move] of path.entries()) {
      const { data, shift } = game.lift(move).state;
      assert.equal(ladderPlan(site, shift.pos).length, path.length - i - 1);
      const entry = { current: data, home: null };
      const saved = { movingHomes: { [id]: entry } };
      const restored = (await decode(await encode(saved, { compress: false }))).data;
      assert.deepEqual(moveSession(level, restored.movingHomes[id]).state.shift.pos, shift.pos);
    }
    assert.equal(game.state.stage, 'loading');
    assert.equal(game.state.shift.pos.mask, FULL);
    assert.equal(game.undo(), true);
    assert.equal(game.state.stage, 'lifting');
    assert.equal(game.redo(), true);
    const home = finish(game);
    assert.equal(home.stars, 3);
    const records = { [id]: { current: null, home: home.data } };
    assert.deepEqual(readMoves(records), records);
    const ordinary = finish(moveSession(level));
    const a = { movingHomes: records };
    const b = { movingHomes: { [id]: { current: null, home: ordinary.data } } };
    assert.deepEqual(merge(a, b).movingHomes, records);
    assert.deepEqual(merge(b, a).movingHomes, records);
  });
}
