import assert from 'node:assert/strict';
import { cases } from '../public/journey/kiln/auction/comebacks.js';
import { album, nextCase } from '../public/journey/kiln/auction/album.js';
import { challengeCode, check, medal, parseChallenge, play, position, receipt, solve } from '../public/journey/kiln/auction/puzzle.js';
import { decode } from '../public/journey/kiln/auction/session.js';

function collect(generator) {
  let step;
  do step = generator.next(); while (!step.done);
  return step.value;
}

const store = new Map();
const storage = {
  getItem: key => store.get(key),
  setItem: (key, value) => store.set(key, value),
};
const book = album(storage);
const challengeIds = new Set();
assert.equal(nextCase(null, book), cases[0]);
for (const item of cases) {
  const puzzle = position(item.record, item.turn);
  const code = challengeCode(puzzle);
  challengeIds.add(code);
  assert.equal(challengeCode(parseChallenge(code)), code);
  for (const bad of [code + '|', code.replace('KAP1', 'KAC1'), code.replace(/^KAP1\|./, 'KAP1|6')]) {
    assert.equal(parseChallenge(bad), null);
  }
  const solution = collect(solve(puzzle));
  const { wins, losses, stops, best, baseline } = solution;
  assert.ok(baseline.player.rank > 1);
  assert.equal(wins.length + losses.length + stops.length, puzzle.moves.length);
  assert.equal(medal(solution, best), 3);
  for (const entry of [...wins, ...losses, ...stops]) {
    const changed = entry.trial.bids.flat().filter((n, i) => n !== puzzle.original.bids.flat()[i]);
    assert.equal(changed.length, 1);
    if (entry.win) {
      assert.ok(entry.result.margin > 0);
      assert.ok(entry.result.margin <= best.result.margin);
      assert.equal(check(solution, receipt(solution, entry)), entry);
    } else {
      assert.equal(receipt(solution, entry), null);
      assert.ok(entry.paused ? entry.trial.short > 0 : entry.result.margin <= 0);
    }
  }
  const replay = decode(best.result.code);
  assert.equal(replay.result.player.rank, 1);
  assert.equal(replay.result.player.total, best.result.player.total);
  const game = play(solution);
  assert.equal(game.stars, 0);
  assert.ok(!game.choose(0, -1));
  assert.equal(game.reveal().column, best.move.column);
  assert.equal(game.reveal().direction, Math.sign(best.move.amount - puzzle.original.bids[item.turn][best.move.column]));
  assert.equal(game.reveal().amount, best.move.amount);
  assert.ok(game.choose(best.move.column, best.move.amount));
  assert.ok(game.choose(best.move.column, best.move.amount));
  assert.equal(game.history.length, 1);
  assert.ok(game.recall(0));
  assert.ok(!game.recall(1));
  assert.equal(game.stars, 3);
  game.reset();
  assert.equal(game.current, null);
  assert.equal(game.best, best);
  assert.ok(book.remember(solution, best));
  assert.ok(!book.remember(solution, wins.at(-1)));
  assert.equal(album(storage).verify(solution), best);
  assert.equal(book.badge(item), 3);
  const offline = album({ setItem() { throw Error('full'); } });
  assert.ok(offline.remember(solution, best));
  assert.ok(!offline.saved);
  assert.equal(offline.verify(solution), best);
}
assert.equal(challengeIds.size, cases.length);
assert.equal(book.stars, cases.length * 3);
assert.equal(book.cleared, cases.length);
assert.equal(nextCase(cases.at(-1), book), cases[0]);
console.log('Verified all', cases.length, 'comeback puzzles and winning decisions');
