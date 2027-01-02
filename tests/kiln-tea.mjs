import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { museumRows, sources } from '../public/journey/museum-directory-core.js';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { commissions, forms } from '../public/journey/kiln/commissions.js';
import { volume, line, pour, service, services, ready } from '../public/journey/kiln/tea/pour.js';

for (const { shape } of forms) {
  for (let k = 0; k <= 100; k++) {
    const height = line(shape, k / 100);
    assert.ok(Math.abs(volume(shape, height) / volume(shape) - k / 100) < 1e-6);
  }
}
assert.ok(Math.abs(line([1, 1], .2) - .2) < 1e-6);
assert.ok(Math.abs(line([0, 2], .125) - .5) < 1e-6);

// Independently enumerate allowed edges and transfer one ladle at a time.
// Check the first distance at which the requested serving can be made.
function distance(game, start) {
  const seen = new Set([String(start)]);
  let frontier = [start];
  for (let n = 0; frontier.length; n++) {
    const next = [];
    for (const current of frontier) {
      if (String(current) === String(game.goal)) return n;
      for (let i = 0; i < 4; i++) {
        const targets = game.mode === 2 ? [(i + 1) % 4] : game.mode === 1 ?
          [i - 1, i + 1].filter(x => x >= 0 && x <= 3) : [0, 1, 2, 3].filter(x => x !== i);
        for (const j of targets) {
          const state = current.slice();
          while (state[i] && state[j] < game.cap[j]) {
            state[i]--;
            state[j]++;
          }
          if (seen.has(String(state))) continue;
          seen.add(String(state));
          next.push(state);
        }
      }
    }
    frontier = next;
  }
  return undefined;
}

let games = 0, transfers = 0;
const layouts = new Set();
for (const [province, , url] of sources) {
  const rows = museumRows(JSON.parse(readFileSync(url)), province, { x: 0, z: 0 }, toWorld);
  for (const row of rows) {
    const orders = commissions(row);
    for (const mode of services.keys()) {
      const game = service(orders, mode);
      const id = [mode, ...game.cap].join('/');
      if (!layouts.has(id)) {
        layouts.add(id);
        assert.equal(distance(game, game.start), game.par);
        for (const j of [1, 2, 3]) {
          const off = pour(game, game.start, 0, j);
          if (off) assert.equal(distance(game, off), game.hint(off)?.left);
        }
      }
      assert.ok(game.par >= 3);
      assert.ok(game.goal.slice(1).every(Boolean));
      assert.equal(pour(game, game.start, 0, 0), null);
      assert.equal(pour(game, game.start, 0, -1), null);
      assert.equal(pour(game, game.start, 1, 0), null);
      if (mode) assert.equal(pour(game, game.start, 0, 2), null);
      let state = game.start;
      for (let i = game.par; i > 0; i--) {
        const { left, move } = game.hint(state);
        assert.equal(left, i);
        const before = state.slice();
        const after = pour(game, state, move.from, move.to);
        assert.deepEqual(state, before);
        assert.deepEqual(after, move.next);
        assert.equal(after.reduce((a, b) => a + b), game.cap[0]);
        assert.ok(after.every((n, k) => n >= 0 && n <= game.cap[k]));
        assert.ok(!after[move.from] || after[move.to] === game.cap[move.to]);
        transfers++;
        state = after;
      }
      assert.ok(ready(game, state));
      assert.equal(game.hint(state).left, 0);
      games++;
    }
  }
}
assert.ok(games > 2000 && layouts.size > 40);
console.log('Tea service', games, 'puzzles,', transfers, 'pours,', layouts.size, 'tray layouts');
