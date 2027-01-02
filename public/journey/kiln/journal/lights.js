import { exhibition, switchAt } from '../gallery/light.js';
import { check, series } from './archive.js';

export function lightRound(book, mode) {
  const game = exhibition(book.orders[0].seed, mode);
  return { ...game, mask: game.start, done: [], later: [], best: Infinity, record: [] };
}

function restore(book, mode, [moves, rewind, record]) {
  const round = lightRound(book, mode);
  const { room, start } = round;
  function follow(keys, mask) {
    check(typeof keys === 'string' && keys.length <= 512 && /^[0-8]*$/.test(keys));
    for (const key of keys) {
      check(room.cost[mask] > 0);
      mask = switchAt(room, mask, Number(key));
      check(mask !== null);
    }
    return mask;
  }
  round.mask = follow(moves, start);
  round.done = [...moves].map(Number);
  follow(rewind, round.mask);
  round.later = [...rewind].map(Number).reverse();
  const end = follow(record, start);
  if (record.length) {
    check(room.cost[end] === 0);
    round.record = [...record].map(Number);
    round.best = round.record.length;
  }
  check(room.cost[round.mask] !== 0 || round.best <= round.done.length);
  return round;
}

export const lights = series(3, restore, round => [
  round.done.join(''), round.later.slice().reverse().join(''), round.record.join(''),
]);
