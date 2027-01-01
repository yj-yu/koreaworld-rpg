import test from 'node:test';
import assert from 'node:assert/strict';
import { files } from '../public/god/rewind/cases.js';
import { streets } from '../public/god/rewind/streets.js';
import {
  trace, readMap, adjacent, transition, roadCost, shortest,
} from '../public/god/rewind/route.js';

// Independent reference. Advance the whole frontier one tick at a time,
// allowing voluntary waits, and spend the extra two ticks on stairs.
// This exercises the assumption that waiting for the signal automatically
// is sufficient, even if a longer walk reaches a green light.
function earliest(lines, phase, avoid) {
  const map = lines.join('');
  const queue = [[map.indexOf('S'), 0, 0]];
  const seen = new Set();
  for (let i = 0; i < queue.length; i++) {
    const [at, progress, delay, now = 0] = queue[i];
    const key = [at, progress, delay, now % 4].join('/');
    if (seen.has(key)) continue;
    seen.add(key);
    if (map[at] === 'E' && progress === 2) return now;
    if (delay > 0) {
      queue.push([at, progress, delay - 1, now + 1]);
      continue;
    }
    queue.push([at, progress, 0, now + 1]);
    for (const [arrow, delta] of [['<', -1], ['>', 1], ['^', -7], ['v', 7]]) {
      if ('<>^v'.includes(map[at]) && arrow !== map[at]) continue;
      const to = at + delta;
      if (to < 0 || to >= map.length) continue;
      if (Math.abs(delta) === 1 && Math.floor(to / 7) !== Math.floor(at / 7)) continue;
      const tile = map[to];
      if ('#~!'.includes(tile) || (avoid && tile === ':')) continue;
      if (tile === 'E' && progress < 2 || tile === '2' && !progress) continue;
      if (tile === '+' && (phase + now) % 4 > 1) continue;
      const add = progress < 2 && tile === String(progress + 1);
      queue.push([to, progress + Number(add), tile === ':' ? 2 : 0, now + 1]);
    }
  }
  return null;
}

test('every published route is solvable under all signals, including without stairs', () => {
  assert.deepEqual(Object.keys(streets).sort(), files.map(f => f.id).sort());
  for (const [name, lines] of Object.entries(streets)) {
    for (const avoid of [false, true]) {
      for (let phase = 0; phase < 4; phase++) {
        const game = trace(lines, phase, avoid);
        assert.ok(game, name + ' must be reachable');
        assert.equal(game.best, earliest(lines, phase, avoid), name);
        const route = shortest(game.map, game.current(), game.options);
        assert.ok(route.steps.length < 147);
        for (const dir of route.steps) {
          const hint = game.hint();
          assert.equal(hint.elapsed, game.best);
          const step = game.step(dir);
          assert.ok(!step.error);
          if (avoid) assert.notEqual(game.map.tiles[step.index], ':');
        }
        assert.equal(game.complete(), true);
        assert.equal(game.current().seen, 2);
        assert.equal(game.current().elapsed, game.best);
        assert.equal(game.assists(), route.steps.length);
        assert.equal(game.hint(), null);
        assert.equal(game.step(0).error, 'arrived');
        assert.ok(game.undo());
        assert.ok(!game.complete());
        game.reset();
        assert.equal(game.current().index, game.map.start);
        assert.equal(game.current().elapsed, 0);
        assert.equal(game.assists(), 0);
        assert.equal(game.wait(), 0);
        assert.equal(game.undo(), false);
      }
    }
  }
});

test('steps stay on the same row, and opposite moves return to the original tile', () => {
  assert.equal(adjacent(6, 1), -1);
  assert.equal(adjacent(7, 3), -1);
  assert.equal(adjacent(1, 0), -1);
  assert.equal(adjacent(48, 2), -1);
  assert.equal(adjacent(3, NaN), -1);
  assert.equal(adjacent(-1, 1), -1);
  for (let i = 0; i < 49; i++) for (let d = 0; d < 4; d++) {
    const n = adjacent(i, d);
    if (n >= 0) assert.equal(adjacent(n, (d + 2) % 4), i);
  }
});

test('signal phase advances during walking and stairs', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(t => roadCost('+', t, 0).wait), [0, 0, 2, 1, 0]);
  assert.deepEqual(roadCost(':', 0, 2), { wait: 0, walk: 3 });
  assert.deepEqual(roadCost('.', 0, 2), { wait: 0, walk: 1 });
  const g = trace(['S:+12.E', ...Array(6).fill('#######')]);
  assert.equal(g.step(1).elapsed, 3);
  assert.equal(g.step(1).elapsed, 5);
  assert.equal(g.wait(), 1);
  g.undo();
  assert.equal(g.wait(), 0);
  assert.equal(g.step(1).wait, 1);
  assert.equal(trace(['S:+12.E', ...Array(6).fill('#######')], 0, true), null);
});

test('blocked moves are explained without corrupting an accepted trail', () => {
  const map = readMap(['SE#.~!.', '21:>...', ...Array(5).fill('.......')]);
  const tryMove = (index, dir, seen = 0) =>
    transition(map, { index, seen, elapsed: 0 }, dir, { phase: 0, noStairs: true });
  assert.equal(tryMove(0, 0).error, 'edge');
  assert.equal(tryMove(0, 1).error, 'tooEarly');
  assert.equal(tryMove(0, 2).error, 'outOfOrder');
  assert.equal(tryMove(3, 3).error, 'wall');
  assert.equal(tryMove(3, 1).error, 'water');
  assert.equal(tryMove(6, 3).error, 'repair');
  assert.equal(tryMove(8, 1).error, 'noStairs');
  assert.equal(tryMove(10, 0).error, 'oneWay');
  assert.equal(tryMove(8, 3, 1).seen, 2);
  assert.equal(tryMove(7, 1, 2).seen, 2);
  const g = trace(streets.bicycle);
  assert.equal(g.step(0).error, 'edge');
  assert.equal(g.trail.length, 1);
  assert.equal(g.current().elapsed, 0);
});

test('dead ends allow undo and an alternate route', () => {
  const g = trace(['S12...E', 'v######', ...Array(5).fill('#######')]);
  g.step(2);
  assert.equal(g.hint().error, 'trapped');
  assert.ok(g.undo());
  assert.equal(g.hint().dir, 1);
});

test('invalid diagrams and signal phases are rejected before search', () => {
  for (const phase of [-1, 4, 1.2, NaN]) assert.throws(() => trace(streets.map, phase));
  for (const row of ['S12E', 'SS12..E', 'S1?2..E', 'S1....E']) {
    assert.throws(() => readMap([row, ...Array(6).fill('.......')]));
  }
  assert.throws(() => readMap(null));
  assert.throws(() => readMap(['S12...E']));
});
