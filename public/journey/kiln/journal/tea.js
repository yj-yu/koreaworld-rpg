import { service, ready, pour } from '../tea/pour.js';
import { series, check } from './archive.js';

export function teaRound(book, mode) {
  const game = service(book.orders, mode);
  return { game, path: [game.start], redo: [], best: Infinity, record: [] };
}

// One digit describes a transfer, regardless of the number of ladles.
// Never trust cached quantities, scores or the state of the solver.
function transfers(path) {
  let result = '';
  for (let i = 1; i < path.length; i++) {
    const from = path[i].findIndex((v, j) => v < path[i - 1][j]);
    const to = path[i].findIndex((v, j) => v > path[i - 1][j]);
    result += (4 * from + to).toString(16);
  }
  return result;
}

function restore(book, mode, [moves, rewind, record]) {
  const round = teaRound(book, mode);
  const { game } = round;
  function follow(keys, start) {
    check(typeof keys === 'string' && keys.length <= 512 && /^[0-9a-f]*$/.test(keys));
    const path = [start];
    for (const digit of keys) {
      const id = parseInt(digit, 16);
      const current = path.at(-1);
      check(!ready(game, current));
      const next = pour(game, current, id >> 2, id % 4);
      check(next);
      path.push(next);
    }
    return path;
  }
  round.path = follow(moves, game.start);
  round.redo = follow(rewind, round.path.at(-1)).slice(1).reverse();
  round.record = follow(record, game.start);
  if (record.length) {
    check(ready(game, round.record.at(-1)));
    round.best = record.length;
  }
  check(!ready(game, round.path.at(-1)) || round.best <= moves.length);
  return round;
}

export const teas = series(3, restore, round => [
  transfers(round.path), transfers([round.path.at(-1), ...round.redo.slice().reverse()]),
  transfers(round.record),
]);
