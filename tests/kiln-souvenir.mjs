import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { museumRows, sources } from '../public/journey/museum-directory-core.js';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { expedition } from '../public/journey/kiln/trail/survey.js';
import { souvenir } from '../public/journey/kiln/trail/stitches.js';
import { recipe, commission, unpack } from '../public/journey/kiln/blueprint.js';
import { album } from '../public/journey/kiln/album.js';
import { cylinder, stroke, suggestion, distance } from '../public/journey/kiln/wheel.js';
import { steps, offsets } from '../public/journey/kiln/ornament.js';
import { hearth } from '../public/journey/kiln/firing.js';
import { grade } from '../public/journey/kiln/pottery.js';

// Exhaustive turns from the opening, using circular distance rather than
// the reverse search. Count all matching rotations, not only par solutions.
function enumerate(bands) {
  let best = Infinity, total = 0;
  const cost = n => Math.min(n, 8 - n);
  for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) for (let c = 0; c < 8; c++) {
    const spin = [a, b, c];
    let y = 1;
    for (let x = 0; x < 8; x++) {
      const digit = Number(bands[y][(x + spin[y]) % 8]);
      if (!digit) { y = -1; break; }
      y += 2 - digit;
      if (y < 0 || y > 2) break;
    }
    if (y === 1) {
      total++;
      best = Math.min(best, cost(a) + cost(b) + cost(c));
    }
  }
  return { best, total };
}

function make(model) {
  const shelf = album(null);
  assert.ok(shelf.add(model));
  assert.ok(!shelf.add(model));
  const game = shelf.session(recipe(model));
  const play = (type, data) => assert.ok(game.play({ type, order: game.order.key, ...data }));
  const target = game.order.form.shape;
  let clay = cylinder();
  while (distance(clay, target)) {
    const move = suggestion(clay, target);
    play('stroke', move);
    clay = stroke(clay, move.from, move.to);
  }
  play('glaze', { id: model.paint });
  for (const id of steps(game.order, offsets(game.order))) play('turn', { id });
  const best = hearth(game.order).optimum;
  best.moves.forEach((id, index) => play('fire', { id, index }));
  assert.equal(grade(game.order, game.page.best).stars, 3);
}
let boards = 0, designs = 0, fired = 0;
for (const [province, , url] of sources) {
  const rows = museumRows(JSON.parse(readFileSync(url)), province, { x: 0, z: 0 }, toWorld);
  for (const row of rows) {
    const route = expedition(rows, row);
    for (const stage of [0, 1, 2]) {
      const puzzle = souvenir(route, stage);
      assert.ok(puzzle.par > 0);
      assert.equal(puzzle.stops.length, stage + 1);
      const check = enumerate(puzzle.inspect('').model.bands);
      assert.equal(check.best, puzzle.par);
      assert.equal(check.total, puzzle.solutions);
      assert.equal(puzzle.inspect('6'), null);
      assert.equal(puzzle.inspect('', 3), null);
      let line = '';
      for (let i = 0; i < puzzle.par; i++) {
        const view = puzzle.inspect(line);
        assert.equal(view.remaining, puzzle.par - i);
        line += view.hint;
      }
      assert.equal(puzzle.inspect(line + '0'), null);
      for (const profile of [0, 1, 2]) {
        const view = puzzle.inspect(line, profile);
        assert.equal(view.thread.stop, 'joined');
        assert.equal(view.remaining, 0);
        const code = recipe(view.model);
        assert.deepEqual(unpack(code), view.model);
        assert.ok(commission(view.model));
        if (boards % 100 === 0) { make(view.model); fired++; }
        designs++;
      }
      boards++;
    }
  }
}
console.log('[PASS] Souvenir', boards, 'boards,', designs, 'recipes,', fired, 'perfect firings');
