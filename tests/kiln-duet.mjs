import assert from 'node:assert/strict';
import { course } from '../public/journey/kiln/beads/course.js';
import { duet, budget } from '../public/journey/kiln/beads/duet.js';
import { pairs } from '../public/journey/kiln/beads/pairs.js';
import { repeats } from '../public/journey/kiln/blueprint.js';

// Independent forward search. Keep dominated holds in the oracle, unlike
// the game, and use a sorted frontier rather than reverse cost buckets.
function minimum(left, right, mirror) {
  const queue = [[0, left.start, right.start]], visited = new Set();
  while (queue.length) {
    queue.sort((a, b) => b[0] - a[0]);
    const [spent, a, b] = queue.pop();
    if (a === left.target && b === right.target) return spent;
    const id = a + ',' + b;
    if (visited.has(id)) continue;
    visited.add(id);
    for (let d = 0; d < 4; d++) {
      const x = a === left.target ? a : left.stops[a][d];
      const y = b === right.target ? b : right.stops[b][mirror ? [0, 3, 2, 1][d] : d];
      if (a !== x || b !== y) queue.push([spent + 1, x, y]);
      if (a !== x) queue.push([spent + 3, x, b]);
      if (b !== y) queue.push([spent + 3, a, y]);
    }
  }
}

const book = { row: { x: 5, z: 7 }, orders: [{ key: 'moon' }] };
let raw = null;
const storage = { getItem: () => raw, setItem: (_, text) => { raw = text; } };

let cases = 0, holds = 0, rescues = 0;
for (let index = 0; index < 24; index++) {
  const game = course(['00112233', '32100321', index.toString(4).padStart(8, '0')], index % 3);
  assert.equal(duet(game, 0, 0, false), null);
  assert.equal(duet(game, 0, game.legs.length, false), null);
  assert.equal(duet(game, 0, 1, 0), null);
  for (const mirror of [false, true]) {
    const last = game.legs.length - 1;
    const round = pairs(book, storage).pair(game, 0, last, mirror);
    const board = round.game;
    assert.equal(board.par, minimum(game.legs[0], game.legs[last], mirror));
    assert.equal(board.print([]), null);
    for (const invalid of [null, [1.2], [-1], [12], ['1'], Array(budget + 1).fill(0)]) {
      assert.equal(board.trace(invalid), null);
      assert.equal(board.hint(invalid), null);
    }
    const moves = round.entry.moves;
    for (let k = 0; k < 12; k++) {
      if (!round.play(k)) continue;
      const hint = board.hint(moves);
      if (hint?.undo) {
        assert.equal(hint.undo, 1);
        rescues++;
      }
      assert.ok(round.play('undo'));
      assert.ok(round.play('redo'));
      assert.ok(round.play('again'));
    }
    while (!board.trace(moves).done) {
      const { key, left, undo } = board.hint(moves);
      assert.equal(undo, 0);
      assert.equal(board.trace(moves).spent + left, board.par);
      if (key >= 4) holds++;
      assert.ok(round.play(key));
    }
    assert.equal(board.trace(moves).spent, board.par);
    assert.equal(board.hint(moves), null);
    assert.deepEqual(round.entry.best, moves);
    assert.equal(round.play(0), false);
    const { bands, tiles } = board.print(moves);
    assert.ok(tiles >= 2 && tiles <= 48);
    assert.ok(bands.every(b => /^[0-3]{8}$/.test(b) && !repeats(b)));
    assert.ok(round.play('undo'));
    const restored = pairs(book, storage).pair(game, 0, last, mirror);
    assert.deepEqual(restored.entry, round.entry);
    assert.ok(restored.play('redo'));
    assert.equal(restored.status, 'saved');
    assert.ok(round.play('again'));
    assert.equal(round.status, 'stale');
    cases++;
  }
}
assert.ok(holds && rescues);
assert.equal(pairs(book, storage).list.length, 8);
const broken = JSON.parse(raw);
broken.data[0].moves = [12];
raw = JSON.stringify(broken);
const damaged = raw;
assert.deepEqual(pairs(book, storage).list, []);
assert.equal(raw, damaged);
console.log({ cases, holds, rescues });
