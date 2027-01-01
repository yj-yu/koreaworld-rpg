import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stage, street } from '../../../public/journey/moving-day/lift/levels.js';
import { ground, route, clear, windy, row, column, cycle } from '../../../public/journey/moving-day/lift/route.js';
import { start, preview, pick, result, step, loadSize } from '../../../public/journey/moving-day/lift/game.js';
import { suggest, plannedTrip } from '../../../public/journey/moving-day/lift/guide.js';
import { fresh, edit, restore, replay } from '../../../public/journey/moving-day/lift/journal.js';

// Each string describes complete trips. A space unloads, s changes bays,
// and 0 stands for box ten. These witnesses are independent of the hints.
const routes = [
  ['12 345 s67 890', '135 24 s79 680'],
  ['45 s12 3678 90', '12 453 s69 078'],
  ['1 265 s34 0 798', 's21 453 s86 790'],
  ['12 34 s0 567 89', '06 s321 45 s78 9'],
  ['13 s24 589 s670', '21 s350 s46 s978'],
  ['12 s34 s560 s789', '34 s21 560 s789'],
  ['12 s0 34 s567 89', '812 s34 5 67 s90'],
  ['21 s34 s569 s780', '21 s34 s567 8 s09']
];

function verifyPath(scene, bay, from, path, time) {
  for (const cell of path) {
    assert.ok(clear(scene, bay, cell, ++time));
    const dy = Math.abs(row(from) - row(cell));
    assert.ok(dy + Math.abs(column(from) - column(cell)) <= 1);
    if (dy) assert.equal(windy(scene, Math.min(row(from), row(cell)), time), false);
    from = cell;
  }
  return from;
}

function verifyWindows(scene) {
  const cells = [...scene.walls, ...scene.gates.map(([cell]) => cell)];
  assert.equal(scene.boxes.length, 10);
  for (const box of scene.boxes) {
    assert.ok(box.cell >= 0 && box.cell < street);
    assert.ok(box.size >= 1 && box.size <= scene.slots);
    for (const name of box.name) assert.ok(name);
    cells.push(box.cell);
    let bays = 0;
    for (const bay of [0, 1]) {
      const base = ground(bay);
      for (let beat = 0; beat < cycle; beat++) {
        const up = route(scene, bay, base, box.cell, beat);
        const down = route(scene, bay, box.cell, base, beat);
        // No platform can arrive at a window and then be stranded above a gate.
        assert.equal(Boolean(down), Boolean(up));
        if (!up) continue;
        bays++;
        assert.equal(verifyPath(scene, bay, base, up, beat), box.cell);
        assert.equal(verifyPath(scene, bay, box.cell, down, beat), base);
      }
    }
    assert.ok(bays > 0);
  }
  assert.equal(cells.length, new Set(cells).size);
}

function verifyRun(scene, routeText) {
  let state = start();
  let log = fresh(scene);
  for (const token of routeText + ' ') {
    const cmd = token === 's' ? 'shift' : token === ' ' ? 'unload' : pick((Number(token) || 10) - 1);
    const move = preview(scene, state, cmd);
    assert.ok(move.next, cmd + ' ' + move.blocked);
    if (cmd !== 'shift') {
      assert.equal(verifyPath(scene, state.bay, state.cell, move.path, state.clock), move.next.cell);
      assert.equal(move.next.clock - state.clock, move.path.length + 1);
    }
    log = edit(scene, log, cmd);
    state = move.next;
    assert.ok(loadSize(scene, state.cargo) <= scene.slots);
    assert.ok(state.yard.length <= scene.yard);
    for (const id of state.yard) assert.ok(!scene.boxes[id].direct);
    assert.deepEqual(replay(scene, restore(scene, JSON.parse(JSON.stringify(log)))), state);
  }
  assert.equal(state.delivered, 10);
  assert.deepEqual(state.yard, []);
  assert.deepEqual(state.cargo, []);
  assert.deepEqual(result(scene, state), { score: 100, moves: routeText.length + 1 });
  assert.equal(suggest(scene, state), null);
  assert.equal(preview(scene, state, 'shift').blocked, 'done');
}

function verifyHints(scene) {
  let state = start();
  for (let turn = 0; !result(scene, state) && turn < 30; turn++) {
    const steps = plannedTrip(scene, state);
    assert.equal(steps.at(-1)?.key, 'unload');
    let next = state;
    for (const action of steps) {
      const before = next.clock;
      next = step(scene, next, action.key);
      assert.equal(next.clock, action.at);
      assert.equal(next.clock - before, action.time);
    }
    if (!state.cargo.length) assert.ok(next.delivered > state.delivered);
    // A player can ask again after each step instead of following an old plan.
    state = step(scene, state, steps[0].key);
  }
  assert.equal(state.delivered, 10);
}

for (const [level, scenarios] of routes.entries()) {
  for (const [night, sequence] of scenarios.entries()) {
    const scene = stage(level, Boolean(night));
    test(scene.title[1] + (night ? ' at night' : ' by day'), () => {
      verifyWindows(scene);
      verifyRun(scene, sequence);
      verifyHints(scene);
    });
  }
}
