import { archive, check } from '../journal/archive.js';
import { commissions } from '../commissions.js';
import { puzzle, rules } from './hinges.js';

function fresh() {
  return { mode: 0, paths: rules.map(() => ({ moves: [], later: [], best: null })) };
}

function restore(trip, data) {
  check(Number.isInteger(data?.mode) && rules[data.mode]);
  check(Array.isArray(data.paths) && data.paths.length === rules.length);
  const paths = data.paths.map(({ moves, later, best }, mode) => {
    const game = puzzle(trip, mode);
    check(Array.isArray(later) && later.length <= 64);
    const state = game.play(moves);
    check(state && game.play(moves.concat(later)));
    check(best === null || game.play(best)?.distance === 0);
    check(state.distance || (best && best.length <= moves.length));
    return { moves, later, best };
  });
  return { mode: data.mode, paths };
}

export function records(trip, storage) {
  const book = { row: trip.home, orders: commissions(trip.home) };
  const codec = {
    fresh,
    fits: () => true,
    encode: page => ({ trip: trip.stamp, page }),
    decode: (_, record) => {
      check(record?.trip === trip.stamp);
      return restore(trip, record.page);
    },
  };
  return archive(storage, book, 'folding-' + trip.index, codec);
}

export function change(game, path, action) {
  const { moves, later } = path;
  if (action === 'undo') {
    if (!moves.length) return false;
    later.unshift(moves.pop());
  } else if (action === 'restart') {
    if (!moves.length && !later.length) return false;
    moves.length = later.length = 0;
  } else {
    const id = action === 'redo' ? later[0] : action;
    const next = game.play(moves.concat([id]));
    if (!next) return false;
    if (action === 'redo') later.shift();
    else later.length = 0;
    moves.push(id);
    if (!next.distance && (!path.best || moves.length < path.best.length)) path.best = moves.slice();
  }
  return true;
}
