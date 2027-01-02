import assert from 'node:assert/strict';
import { begin, apply, publicTable, rankings } from '../public/journey/kiln/draft/match.js';
import { points, exhibits, preview } from '../public/journey/kiln/draft/rules.js';
import { decode, encode, match, review } from '../public/journey/kiln/draft/record.js';
import { advice, supply } from '../public/journey/kiln/draft/strategy.js';

const make = (n, theme = 0, seed = 24) => ({ players: Array(n).fill('local'), theme, seed });
for (const config of [
  null, {}, make(1), make(5), make(2, 6), make(2, 2, -1), make(2, 1, 10000),
  make(2, 2, 0.5), { ...make(2), players: Array(2) }, { ...make(2), players: ['local', 'guest'] },
]) assert.equal(begin(config), null);

const ticket = token => ({ type: 'bid', token });
const pick = (lot, cell) => ({ type: 'place', lot, cell });
const before = begin(make(3));
const first = apply(before, ticket(7));
assert.deepEqual(publicTable(first), publicTable(apply(before, ticket(3))));
assert.deepEqual(advice(publicTable(first)), advice(publicTable(apply(before, ticket(3)))));
assert.ok(!('deck' in publicTable(first)) && !('bids' in publicTable(first)));
for (const invalid of [ticket(0), ticket(10), ticket(1.5), ticket('1'), null, {}, pick(0, 1)]) {
  assert.equal(apply(first, invalid), null);
}
const reveal = apply(apply(first, ticket(9)), ticket(7));
assert.deepEqual(reveal.order, [1, 0, 2]);
assert.equal(reveal.actor, 1);
assert.equal(reveal.hands[0].length, 8);
assert.equal(before.hands[0].length, 9);
for (const invalid of [ticket(1), pick(4, 0), pick(-1, 0), pick(1, 9), pick(0.5, 1), pick(0, null)]) {
  assert.equal(apply(reveal, invalid), null);
}
const next = apply(apply(apply(reveal, pick(0, 0)), pick(0, 0)), pick(0, 0));
assert.equal(next.lots[0], reveal.lots[3]);
assert.equal(next.actor, 1);
assert.equal(apply(next, ticket(9)), null);
const tied = apply(apply(apply(next, ticket(1)), ticket(1)), ticket(1));
assert.deepEqual(tied.order, [1, 2, 0]);
assert.equal(apply(tied, pick(1, 0)), null);
assert.deepEqual(rankings(before).map(player => player.rank), [1, 1, 1]);

// Independent scoring by checking each place against its upper and
// left neighbours, then evaluating equality partitions of completed lines.
function score(board, theme) {
  let result = 0;
  const traits = [p => p % 3, p => Math.trunc(p / 3)];
  for (const [i, piece] of board.entries()) {
    if (piece === null) continue;
    if (exhibits[theme].focus.includes(i) && traits[Math.floor(theme / 3)](piece) === theme % 3) result += 4;
    for (const step of [1, 3]) {
      if (i < step || (step === 1 && i % 3 === 0)) continue;
      const near = board[i - step];
      if (near === null) continue;
      for (const attr of traits) {
        if (attr(piece) === attr(near)) result++;
        if (step === 1 ? i % 3 !== 2 : i < 6) continue;
        const far = board[i - 2 * step];
        if (far === null) continue;
        const [a, b, c] = [piece, near, far].map(attr);
        if ((a === b && b === c) || (a !== b && a !== c && b !== c)) result += 3;
      }
    }
  }
  return result;
}
for (let i = 0; i < 729; i++) {
  const line = [i % 9, Math.floor(i / 9) % 9, Math.floor(i / 81)];
  const board = [...line, ...Array(6).fill(null)];
  const theme = i % 6;
  assert.equal(points(board, exhibits[theme]).total, score(board, theme));
}
assert.equal(points(Array(9).fill(0), exhibits[0]).total, 72);
assert.equal(preview(before.boards[0], before.exhibit, 1, 9), null);

let games = 0, placements = 0;
const styles = ['collector', 'weaver', 'rival'];
for (const count of [2, 3, 4]) {
  for (const theme of exhibits.keys()) {
    for (const seed of [0, 17, 9999]) {
      const config = make(count, theme, seed);
      const game = match(config);
      assert.equal(game.code, null);
      assert.equal(game.branch(1), null);
      assert.equal(game.frame(0), null);
      const moves = [];
      while (game.table.phase !== 'done') {
        const table = game.table;
        const { actor, boards, lots } = table;
        const move = advice(table, styles[(seed + actor) % styles.length]);
        moves.push(move);
        const snapshot = JSON.stringify(table);
        assert.ok(game.play(move));
        assert.equal(JSON.stringify(table), snapshot);
        if (move.type === 'place') {
          const piece = lots[move.lot], board = boards[actor];
          const projected = preview(board, table.exhibit, move.cell, piece);
          assert.deepEqual(projected.next, game.table.boards[actor]);
          assert.equal(projected.gain, score(projected.next, theme) - score(board, theme));
          placements++;
        }
      }
      const finished = game.table;
      assert.equal(game.play(ticket(1)), false);
      assert.equal(advice(finished), null);
      assert.equal(finished.lots.length, 1);
      assert.equal(supply(finished)[finished.lots[0]], 1);
      assert.ok(finished.hands.every(hand => !hand.length));
      assert.ok(finished.boards.every(b => !b.includes(null)));
      assert.equal(game.size, count * 18);
      const code = game.code;
      assert.deepEqual(decode(code), { config, moves });
      assert.equal(encode(config, moves.slice(1)), null);
      assert.equal(review(config, [...moves, ticket(1)]), null);
      assert.deepEqual(game.frame(game.size).table, finished);
      assert.equal(game.frame(-1), null);
      assert.equal(game.frame(game.size + 1), null);
      const fork = game.branch(7);
      assert.equal(fork.table.round, 7);
      for (const move of moves.slice(fork.size)) assert.ok(fork.play(move));
      assert.equal(fork.code, code);
      assert.equal(game.branch(9), null);
      for (const bad of [code + '0', code.slice(1), code.replace(/-\d+$/, '-' + '0'.repeat(count * 27))]) {
        assert.equal(decode(bad), null);
      }
      games++;
    }
  }
}
for (const invalid of [null, '', 'x'.repeat(500), 'MW1-3-1-00-99']) assert.equal(decode(invalid), null);
const bots = match({ ...make(3), players: styles });
assert.equal(bots.table.phase, 'done');
const solo = match({ ...make(4), players: ['local', ...styles] });
let turns = 0;
while (solo.table.phase !== 'done') {
  assert.equal(solo.table.actor, 0);
  assert.ok(solo.play(advice(solo.table)));
  turns++;
}
assert.equal(turns, 18);
console.log({ games, placements, lines: 729, soloTurns: turns });

const { lesson, opening, solve, margin } = await import('../public/journey/kiln/draft/endgame.js');
const { scenarios } = await import('../public/journey/kiln/draft/school.js');
let paths = 0;
assert.equal(solve({ config: make(2), moves: [] }), null);
for (const args of scenarios) {
  const study = lesson(args);
  const data = opening(...args);
  const result = solve(data);
  assert.ok(study.initial < 0 && study.target > 0);
  assert.ok(result.paths.at(-1).lead < 0);
  const sequences = new Set();
  // Replay each candidate through ordinary human vs computer controls.
  for (const path of result.paths) {
    assert.equal(path.moves.length, 4);
    const session = match(data.config, data.moves);
    for (const move of path.moves) assert.ok(session.play(move));
    assert.equal(session.table.phase, 'done');
    assert.equal(margin(session.table), path.lead);
    sequences.add(JSON.stringify(path.moves));
    paths++;
  }
  assert.equal(sequences.size, result.paths.length);
  assert.equal(study.play(ticket(10)), false);
  assert.equal(study.undo(), false);
  const initial = study.game.table;
  for (const move of result.paths.at(-1).moves) assert.ok(study.play(move));
  assert.ok(study.best < 0);
  assert.equal(study.hint(), undefined);
  for (let i = 0; i < 4; i++) assert.ok(study.undo());
  assert.deepEqual(study.game.table, initial);
  for (let i = 0; i < 4; i++) {
    assert.equal(study.best, result.target);
    assert.ok(study.play(study.hint()));
  }
  assert.equal(margin(study.game.table), result.target);
  assert.equal(study.depth, 4);
  study.reset();
  assert.equal(study.depth, 0);
  assert.deepEqual(study.game.table, initial);
}
console.log({ comebacks: scenarios.length, paths });
