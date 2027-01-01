import { clay } from './clay.js';
import { archive, check } from '../journal/archive.js';

function fresh() {
  return {
    mode: 0,
    slots: [0, 1, 2].map(() => ({ moves: [], redo: [], best: null, free: null })),
  };
}

function decode(book, data) {
  check(Number.isInteger(data?.mode) && data.mode >= 0 && data.mode <= 2);
  check(Array.isArray(data.slots) && data.slots.length === 3);
  const slots = data.slots.map(({ moves, redo, best, free }, i) => {
    const game = clay(book.orders[i]);
    check(Array.isArray(redo) && redo.length <= 96);
    const state = game.play(moves);
    check(state !== null && game.play(moves.concat(redo)) !== null);
    check(best === null || game.play(best) === 0);
    check(state !== 0 || (best && best.length <= moves.length));
    check(free === null || (best && game.bands(free)));
    return { moves, redo, best, free };
  });
  return { mode: data.mode, slots };
}

export function notebook(book, storage) {
  return archive(storage, book, 'marbling', { fresh, decode, encode: data => data, fits: () => true });
}

export function action(game, slot, command) {
  const { moves, redo, best } = slot;
  if (command === 'studio') {
    if (!best) return false;
    slot.free = slot.free === null ? 0 : null;
    return true;
  }
  if (slot.free !== null) {
    const state = command === 'reset' ? 0 : game.roll(slot.free, command);
    if (state === null || state === slot.free) return false;
    slot.free = state;
    return true;
  }
  if (command === 'undo') {
    if (!moves.length) return false;
    redo.unshift(moves.pop());
  } else if (command === 'reset') {
    if (!moves.length && !redo.length) return false;
    moves.length = redo.length = 0;
  } else if (command === 'recall') {
    if (!best) return false;
    slot.moves = best.slice();
    redo.length = 0;
  } else {
    const id = command === 'redo' ? redo[0] : command;
    const result = game.play(moves.concat(id));
    if (result === null) return false;
    if (command === 'redo') redo.shift();
    else redo.length = 0;
    moves.push(id);
    if (!result && (!best || moves.length < best.length)) slot.best = moves.slice();
  }
  return true;
}
