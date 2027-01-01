import test from 'node:test';
import assert from 'node:assert/strict';
import { streets } from '../public/god/rewind/streets.js';
import { transition } from '../public/god/rewind/route.js';
import { sweep } from '../public/god/rewind/sweep.js';

// Exhaust the time-expanded graph, retaining later arrivals and voluntary
// waits. This checks the pruning and tie-break in the hint search against
// a slower walk under the same tested street rules.
function finishes(game, options) {
  const { map, budget, sites } = game;
  const frontier = Array.from({ length: budget + 1 }, () => new Map());
  const end = new Map();
  function add(state) {
    if (state.elapsed > budget) return;
    const key = [state.index, state.seen, state.mask].join('/');
    frontier[state.elapsed].set(key, state);
  }
  add(game.read());
  for (const tick of frontier) {
    for (const s of tick.values()) {
      if (s.index === map.end) {
        if (!end.has(s.mask)) end.set(s.mask, s.elapsed);
        continue;
      }
      add({ ...s, elapsed: s.elapsed + 1 });
      for (let dir = 0; dir < 4; dir++) {
        const next = transition(map, s, dir, options);
        if (next.error) continue;
        const site = sites.findIndex(x => x.index === next.index);
        next.mask = site < 0 ? s.mask : s.mask | (1 << site);
        add(next);
      }
    }
    tick.clear();
  }
  return [...end].map(([mask, elapsed]) => ({
    mask, elapsed,
    points: sites.filter((_, i) => mask & (1 << i)).reduce((sum, site) => sum + site.value, 0),
  })).sort((a, b) => b.points - a.points || a.elapsed - b.elapsed);
}

function follow(game, optimum) {
  while (!game.read().complete) {
    const before = game.read();
    const dir = game.hint();
    assert.deepEqual(game.read(), before);
    assert.equal(game.move(dir), null);
    assert.ok(game.read().elapsed > before.elapsed && game.read().elapsed <= game.budget);
  }
  const done = game.read();
  assert.equal(done.seen, 2);
  assert.equal(done.points, optimum.points);
  assert.equal(done.elapsed, optimum.elapsed);
  assert.equal(game.hint(), null);
  assert.equal(game.move(0), 'arrived');
  assert.deepEqual(game.read(), done);
}

test('every search has competing evidence routes and optimal hints for all signals and stair choices', () => {
  for (const id of Object.keys(streets)) {
    for (let phase = 0; phase < 4; phase++) {
      for (const noStairs of [false, true]) {
        const game = sweep(id, phase, noStairs);
        assert.equal(new Set(game.sites.map(s => s.index)).size, 4);
        for (const site of game.sites) assert.equal(game.map.tiles[site.index], '.');
        const ways = finishes(game, { phase, noStairs });
        assert.equal(ways.reduce((all, w) => all | w.mask, 0), 15);
        assert.ok(!ways.some(w => w.mask === 15));
        assert.ok(ways[0].elapsed > Math.min(...ways.map(w => w.elapsed)));
        assert.equal(game.best, ways[0].points);
        follow(game, ways[0]);
      }
    }
  }
});

test('a detour changes the attainable score, a rejected step consumes nothing, undo restores the evidence', () => {
  const game = sweep('bicycle');
  const initial = game.read();
  assert.equal(game.undo(), false);
  assert.equal(game.move(0), 'edge');
  for (let lap = 0; lap < 4; lap++) {
    assert.equal(game.move(1), null);
    assert.equal(game.move(3), null);
  }
  const stuck = game.read();
  assert.equal(game.move(1), 'deadline');
  assert.deepEqual(game.read(), stuck);
  const [remaining] = finishes(game, { phase: 0, noStairs: false });
  assert.ok(remaining.points < game.best);
  follow(game, remaining);
  const steps = game.read().steps;
  let restored = false;
  for (let i = 0; i < steps; i++) {
    const before = game.read();
    assert.equal(game.undo(), true);
    if (before.points && !game.read().points) {
      assert.equal(game.read().mask, 0);
      restored = true;
    }
  }
  assert.ok(restored);
  assert.deepEqual(game.read(), initial);
  const best = finishes(game, { phase: 0, noStairs: false })[0];
  follow(game, best);
  game.reset();
  assert.deepEqual(game.read(), initial);
  assert.throws(() => sweep('constructor'), RangeError);
  assert.throws(() => sweep('bicycle', 4), RangeError);
});
