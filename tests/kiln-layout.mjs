import assert from 'node:assert/strict';
import { match, decode } from '../public/journey/kiln/draft/record.js';
import { exhibits, points } from '../public/journey/kiln/draft/rules.js';
import { arrange, build, planFor, studyOf, losses } from '../public/journey/kiln/draft/arrange.js';
import { explorer, milestones, practice, recommendation } from '../public/journey/kiln/draft/practice.js';

function solve(study, prefix) {
  const engine = arrange(study, prefix);
  let step;
  do { step = engine.next(); } while (!step.done);
  return step.value;
}

const cells = Array.from({ length: 9 }, (_, i) => i);
const unique = { pieces: cells, cells, exhibit: exhibits[0] };
const all = solve(unique, []);
assert.equal(all.all.count, 362880);
assert.ok(all.destinations.every(entry => entry.count === 40320));
assert.equal(all.histogram.reduce((a, b) => a + b, 0), 362880);
assert.equal(points(all.all.best, unique.exhibit).total, all.all.total);
const identical = solve({ ...unique, pieces: Array(9).fill(0) }, []);
assert.deepEqual([identical.all.count, identical.all.total, identical.all.ways], [1, 72, 1]);
assert.ok(identical.destinations.every(entry => entry.total === 72 && entry.ways === 1));
for (const invalid of [[1, 1], ['0'], [10], [-1], [NaN], false, null]) {
  assert.equal(solve(unique, invalid), null);
  assert.equal(planFor(unique, invalid, cells), null);
}
assert.equal(planFor(unique, [2], cells), null);
assert.equal(planFor(unique, [], Array(9).fill(2)), null);

// Independent check. Try every legal remaining sequence of placements
// in draft order, then merge identical end boards by their printed faces.
function compare(study, prefix) {
  const visited = new Map();
  function walk(path, board) {
    if (path.length === 9) {
      const key = board.join('');
      if (!visited.has(key)) visited.set(key, { total: points(board, study.exhibit).total, board });
      return;
    }
    for (const cell of cells) if (board[cell] === null) {
      const next = board.slice();
      next[cell] = study.pieces[path.length];
      walk([...path, cell], next);
    }
  }
  walk(prefix, build(study.pieces, prefix));
  const result = solve(study, prefix);
  const maxima = [...visited.values()];
  const best = Math.max(...maxima.map(row => row.total));
  assert.equal(result.all.total, best);
  assert.equal(result.all.count, maxima.length);
  assert.equal(result.all.ways, maxima.filter(row => row.total === best).length);
  const bins = Array(73).fill(0);
  for (const row of maxima) bins[row.total]++;
  assert.deepEqual([...result.histogram], bins);
  for (const cell of cells) {
    if (prefix.includes(cell) || prefix.length === 9) {
      assert.equal(result.destinations[cell].count, 0);
      continue;
    }
    const eligible = maxima.filter(row => row.board[cell] === study.pieces[prefix.length]);
    const candidate = result.destinations[cell];
    assert.equal(candidate.count, eligible.length);
    assert.equal(candidate.total, Math.max(...eligible.map(row => row.total)));
    const path = planFor(study, [...prefix, cell], candidate.best);
    assert.deepEqual(build(study.pieces, path), candidate.best);
  }
  return visited.size;
}

let checked = 0, studies = 0, improved = 0;
for (const theme of exhibits.keys()) {
  const players = ['rival', 'weaver', 'collector', 'weaver'].slice(0, 2 + theme % 3);
  const game = match({ players, theme, seed: 333 * theme });
  const original = game.code;
  assert.equal(studyOf(game, players.length), null);
  for (const seat of players.keys()) {
    const study = studyOf(game, seat);
    studies++;
    assert.deepEqual(build(study.pieces, study.cells), game.table.boards[seat]);
    assert.deepEqual(study.tickets.slice().sort(), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const result = solve(study, []);
    assert.equal(result.prefixes.at(-1).total, study.totals[seat]);
    const cost = losses(study, result);
    assert.ok(cost.every(row => row.cost >= 0));
    const available = result.all.total - study.totals[seat];
    assert.equal(cost.reduce((a, row) => a + row.cost, 0), available);
    if (available > 0) improved++;
    const flash = milestones(study, result);
    if (flash.lastWin) assert.ok(flash.lastWin.before > study.leader && flash.lastWin.after <= study.leader);
    if (flash.lastTie) assert.ok(flash.lastTie.before >= study.leader && flash.lastTie.after < study.leader);
    const player = practice(study);
    assert.equal(player.rewind(10), false);
    assert.equal(player.undo(), false);
    assert.equal(player.redo(), false);
    assert.ok(player.rewind(3));
    assert.equal(player.move(study.cells[0]), false);
    assert.ok(player.undo());
    assert.ok(player.redo());
    for (let i = 3; i <= 9; i++) {
      const prefix = study.cells.slice(0, i);
      checked += compare(study, prefix);
      assert.equal(solve(study, prefix).all.total, result.prefixes[i - 1].total);
    }
    player.rewind(0);
    for (let i = 0; i < 9; i++) {
      const { path } = player.inspect();
      const search = i ? solve(study, path) : result;
      assert.equal(search.all.total, result.all.total);
      const cell = recommendation(study, path, search);
      assert.ok(player.move(cell));
      assert.equal(player.redo(), false);
    }
    const end = player.inspect();
    assert.equal(end.best.total, result.all.total);
    assert.equal(end.score.total, end.best.total);
    assert.equal(player.move(0), false);
    assert.equal(recommendation(study, end.path, result), null);
    const tape = decode(original);
    for (let i = 0; i < 9; i++) tape.moves[study.turns[i] - 1].cell = end.path[i];
    const alternative = match(tape.config, tape.moves);
    assert.deepEqual(alternative.table.boards[seat], end.board);
    for (const id of players.keys()) if (id !== seat) {
      assert.deepEqual(alternative.table.boards[id], game.table.boards[id]);
    }
    assert.equal(game.code, original);
  }
}
assert.ok(improved > 0);

// A queued callback may already be in the browser's frame list when
// cancelled. It must not paint over a new player's analysis.
const queue = [];
const tool = explorer(unique, fn => queue.push(fn), () => {});
const stale = () => assert.fail('stale callback');
tool.search([], stale, stale);
let result;
tool.search(cells.slice(0, 8), stale, answer => { result = answer; });
while (queue.length) queue.shift()();
assert.equal(result.all.count, 1);
tool.search(cells.slice(0, 8), stale, answer => assert.equal(answer, result));
assert.equal(queue.length, 0);
tool.search([], stale, stale);
tool.stop();
queue.shift()();
console.log({ studies, improved, checked, distinctLayouts: all.all.count });
