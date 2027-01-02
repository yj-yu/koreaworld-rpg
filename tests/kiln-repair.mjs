import { seams, starts, workshop } from '../public/journey/kiln/repair/seams.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { museumRows, sources } from '../public/journey/museum-directory-core.js';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { commissions } from '../public/journey/kiln/commissions.js';
import { fracture, rotate, project, alternatives } from '../public/journey/kiln/repair/fragments.js';
import { repair, resolver, fit } from '../public/journey/kiln/repair/assembly.js';

function connected(cells) {
  const component = new Set([cells[0]]);
  for (const a of component) {
    for (const b of cells) {
      if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1) component.add(b);
    }
  }
  return component.size === cells.length;
}

// Tile the first uncovered cell using explicit sets of coordinates.
// This counts each layout once without using the production solver's
// piece ordering, masks or memoization.
function coverCount(options) {
  const bySquare = Array.from({ length: 24 }, () => []);
  for (const poses of options) {
    for (const pose of poses) {
      for (const p of pose.cells) bySquare[p.index].push(pose);
    }
  }
  const occupied = new Set(), placed = new Set();
  function fill(start) {
    while (occupied.has(start)) start++;
    if (start === 24) return Number(placed.size === options.length);
    let total = 0;
    for (const { id, cells } of bySquare[start]) {
      if (placed.has(id) || cells.some(p => occupied.has(p.index))) continue;
      placed.add(id);
      for (const p of cells) occupied.add(p.index);
      total += fill(start + 1);
      for (const p of cells) occupied.delete(p.index);
      placed.delete(id);
    }
    return total;
  }
  return fill(0);
}

let orders = 0, ambiguous = 0, stuck = 0;
for (const [province, , url] of sources) {
  const rows = museumRows(JSON.parse(readFileSync(url)), province, { x: 0, z: 0 }, toWorld);
  for (const venue of rows) {
    for (const order of commissions(venue)) {
      const puzzle = fracture(order);
      const fixed = puzzle.fragments.map(() => null);
      const search = resolver(puzzle);
      const answer = search.solve(fixed);
      assert.ok(answer?.count >= 1);
      if (answer.count > 1) ambiguous++;
      assert.equal(answer.count, coverCount(alternatives(puzzle)));
      for (const pose of answer.steps) fixed[pose.id] = pose;
      assert.ok(fit(puzzle, fixed).complete);
      for (const [first, second, third, fourth] of puzzle.fragments) {
        assert.ok(first.length > 1 && connected(first));
        assert.deepEqual(rotate(fourth), first);
        assert.deepEqual(rotate(first), second);
        assert.deepEqual(rotate(second), third);
        for (const shape of [first, second]) {
          const width = 1 + Math.max(...shape.map(p => p.x));
          const height = 1 + Math.max(...shape.map(p => p.y));
          assert.ok(width * height <= 16);
        }
      }
      if (orders % 31 === 0) {
        for (const options of alternatives(puzzle)) {
          for (const option of options) {
            const test = fixed.map(() => null);
            test[option.id] = option;
            if (!search.solve(test)) {
              stuck++;
              assert.deepEqual(search.advice(test), { type: 'lift', id: option.id });
            }
          }
        }
      }
      orders++;
    }
  }
}
assert.ok(stuck > 0);
for (let seed = 0; seed < 12; seed++) {
  // A symmetric chart exercises alternative covers and duplicate rotations.
  const item = { seed, motif: { bands: Array(3).fill('00000000') } };
  const game = repair(item);
  const { puzzle } = game;
  const count = resolver(puzzle).solve(puzzle.fragments.map(() => null)).count;
  assert.ok(count > 1);
  assert.equal(count, coverCount(alternatives(puzzle)));
  assert.equal(project(puzzle, -1, 0, 0), null);
  assert.equal(game.choose(9), false);
  assert.equal(game.place(24), 'edge');
  assert.equal(game.undo(), false);
  while (!game.board.complete) {
    const action = game.hint();
    assert.equal(action.type, 'place');
    assert.equal(game.place(action.anchor), 'ok');
    if (!game.board.complete) {
      const next = game.hint();
      const used = game.board.used;
      assert.equal(game.place(action.anchor) === 'ok', false);
      assert.equal(game.board.used, used);
      assert.equal(game.selected, next.id);
    }
  }
  assert.equal(game.hint().type, 'finish');
  checkGold(game.board.mounts);
  assert.ok(game.remove());
  assert.equal(game.board.complete, false);
  assert.ok(game.undo());
  assert.ok(game.board.complete);
  assert.ok(game.redo());
  assert.equal(game.board.complete, false);
  game.clear();
  assert.equal(game.board.used, 0);
  assert.equal(game.hints, 0);
  assert.equal(game.undoable, false);
}
console.log('Inlay orders', orders, 'multiple covers', ambiguous, 'dead ends detected', stuck);

function checkGold(mounts) {
  const lines = seams(mounts);
  assert.equal(seams(mounts.slice(1)), null);
  const game = workshop(lines);
  let frame = game.inspect();
  const target = frame.par;
  while (!frame.done) {
    assert.ok(frame.choices.includes(frame.hint));
    assert.equal(game.play(-1), false);
    assert.ok(game.play(frame.hint));
    assert.ok(game.undo());
    assert.deepEqual(game.inspect().strokes, frame.strokes);
    assert.ok(game.redo());
    frame = game.inspect();
    assert.equal(frame.estimate, target);
    assert.ok(frame.strokes.flat().length <= 2 * lines.length);
  }
  assert.equal(frame.strokes.length, target);
  const segments = frame.strokes.flatMap(path => path.slice(1).map((b, i) => [path[i], b].sort((x, y) => x - y)));
  assert.deepEqual(segments.sort(), lines.slice().sort());
  assert.equal(game.play(0), false);
  game.reset();
  assert.equal(game.inspect().undo, false);
  assert.equal(game.inspect().remaining.length, lines.length);
}

// Independent exhaustive walks on all subgraphs of two neighbouring squares.
// Include the cases of a closed loop, an even start between odd endpoints,
// and several isolated strokes. No parity rule is used by this oracle.
const grid = [[0,1], [1,2], [0,9], [1,10], [2,11], [9,10], [10,11]];
const cache = new Map();
function least(mask, tip) {
  if (!mask) return 0;
  const key = mask + '/' + tip;
  if (cache.has(key)) return cache.get(key);
  let best = Infinity;
  for (const [i, pair] of grid.entries()) {
    if (!(mask & (1 << i))) continue;
    for (const start of pair) {
      const end = pair.find(id => id !== start);
      best = Math.min(best, Number(start !== tip) + least(mask ^ (1 << i), end));
    }
  }
  cache.set(key, best);
  return best;
}
for (let mask = 0; mask < 128; mask++) {
  const lines = grid.filter((_, i) => mask & (1 << i));
  for (const tip of [null, 0, 1, 2, 9, 10, 11]) assert.equal(starts(lines, tip), least(mask, tip));
  for (const first of new Set(lines.flat())) {
    const game = workshop(lines);
    assert.ok(game.play(first));
    const optimum = 1 + least(mask, first);
    while (!game.inspect().done) {
      assert.equal(game.inspect().estimate, optimum);
      assert.ok(game.play(game.inspect().hint));
    }
    assert.equal(game.inspect().strokes.length, optimum);
  }
}
