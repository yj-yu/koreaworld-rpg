import test from 'node:test';
import assert from 'node:assert/strict';
import { neighbours } from '../public/journey/move/stories.js';
import { levelIds, readMoves } from '../public/journey/move/record.js';
import { accessible, emptyTruck, pack, ready, replayTruck } from '../public/journey/move/truck.js';
import { floorState, roomPlan } from '../public/journey/move/room.js';
import { moveSession } from '../public/journey/move/session.js';
import { loadAdvice, finishLoad, floorAdvice } from '../public/journey/move/coach.js';

test('a wide parcel shares weight according to support width, including parcels on top', () => {
  const make = (w, mass, limit) => ({ w, h: 1, mass, limit, rotate: false });
  const plan = { boxes: [make(2, 2, 4), make(1, 2, 3), make(3, 5, 5), make(1, 2, 0)] };
  const left = pack(plan, emptyTruck(), 0, 0).truck;
  assert.equal(pack(plan, left, 2, 0).error, 'gap');
  assert.equal(pack(plan, left, 1, 2, true).error, 'upright');
  assert.equal(pack(plan, left, 0, 0).error, 'aboard');
  assert.equal(pack(plan, left, 2, 4).error, 'side');
  const both = pack(plan, left, 1, 2).truck;
  const bridge = pack(plan, both, 2, 0).truck;
  const snapshot = structuredClone(bridge);
  assert.deepEqual(bridge.loads, [10 / 3, 5 / 3, 0]);
  assert.deepEqual(pack(plan, bridge, 3, 1), { error: 'crush', blocked: 0 });
  assert.deepEqual(bridge, snapshot);
  assert.equal(ready({ boxes: bridge.stack, maxMoment: 0 }, bridge), 'tilt');
  assert.equal(accessible(bridge, new Set(), 1), false);
  assert.equal(accessible(bridge, new Set([2]), 1), true);
});

test('the solver preserves viable deviations and distinguishes timeout from a dead end', () => {
  const { plan } = moveSession(0).state;
  const fork = [plan.solution[1]];
  const truck = replayTruck(plan, fork);
  assert.deepEqual(loadAdvice(plan, fork, 0), { keep: 0, move: plan.solution[0], limited: true });
  const hint = loadAdvice(plan, fork);
  assert.equal(hint.keep, 1);
  const result = finishLoad(plan, truck);
  assert.deepEqual(result.moves[0], hint.move);
  assert.equal(ready(plan, replayTruck(plan, fork.concat(result.moves))), null);
  const impossible = finishLoad({ ...plan, maxMoment: -1 }, replayTruck(plan, plan.solution));
  assert.equal(impossible.exhausted, false);
  assert.equal(impossible.moves, null);
});

test('no wrapping furniture across a row, obstructing services or trapping a parcel', () => {
  const room = roomPlan(0);
  assert.equal(floorState(room, [[0, 6, false]]).error, 'side');
  assert.equal(floorState(room, [[0, room.door, false]]).error, 'reserved');
  assert.equal(floorState(room, [[0, 0, false], [1, 1, true]]).error, 'occupied');
  const tiny = { ...room, sizes: Array(10).fill(1) };
  const isolated = (...ids) => floorState(tiny, ids.map((at, i) => [i, at, false]));
  assert.equal(isolated(44, 46, 38).error, 'service');
  assert.equal(isolated(0, 1, 7).error, 'stranded');
});

function adjacent(a, b) {
  return Math.abs(a % 7 - b % 7) + Math.abs(Math.floor(a / 7) - Math.floor(b / 7)) === 1;
}

for (const [level, id] of levelIds.entries()) {
  test(id + ' can be packed, restored after each move and unloaded in two orders', () => {
    const person = neighbours[level];
    assert.equal(person.id, id);
    assert.equal(new Set(person.items.map(([name]) => name)).size, 10);
    let entry;
    const save = (key, data) => { entry = readMoves({ [key]: structuredClone(data) })[id]; };
    const resume = () => moveSession(level, entry, save);
    const game = resume();
    assert.equal(game.depart().error, 'incomplete');
    for (let count = 0; count < 10; count++) {
      const { plan, data } = game.state;
      const hint = loadAdvice(plan, data.load);
      assert.equal(hint.keep, count);
      assert.ok(game.drop(...hint.move).state);
      assert.deepEqual(resume().state.data, game.state.data);
    }
    assert.ok(game.state.truck.grid.every(i => i !== null));
    assert.ok(game.depart().state);
    const departure = structuredClone(entry);
    for (const reverse of [false, true]) {
      entry = structuredClone(departure);
      assert.equal(resume().eat(0).error, 'unfinished');
      for (let count = 0; count < 10; count++) {
        const session = resume();
        const { room, truck, data, removed } = session.state;
        const candidates = truck.stack.filter(b => accessible(truck, removed, b.id));
        const box = candidates.at(reverse ? -1 : 0).id;
        const at = floorAdvice(room, data.delivery, box);
        const { floor } = session.place(...at).state;
        assert.equal(floor.placed.size, count + 1);
        for (const [parcel, path] of floor.paths) {
          assert.equal(path[0], room.door);
          for (const [i, cell] of path.entries()) {
            assert.equal(floor.grid[cell], null);
            assert.notEqual(room.floor[cell], '#');
            if (i) assert.ok(adjacent(path[i - 1], cell));
          }
          assert.ok(floor.placed.get(parcel).some(cell => adjacent(path.at(-1), cell)));
        }
      }
      assert.equal(resume().eat(3).state.stars, 3);
      assert.equal(resume().home.data.meal, 3);
      assert.equal(entry.current, null);
    }
  });
}
