import { archive, check } from '../journal/archive.js';
import { clay } from '../marbling/clay.js';
import { course, limit } from './course.js';

const capacity = 12;
function blank(mode, state) {
  return { mode, state, moves: [], redo: [], best: null };
}

// Save rod offsets, not arbitrary grids. Rebuild the course and validate
// all paths before replaying an unfamiliar record.
function decode(book, list) {
  check(Array.isArray(list) && list.length <= capacity);
  const seen = new Set();
  return list.map(entry => {
    const { mode, state, moves, redo, best } = entry;
    check(Number.isInteger(mode) && mode >= 0 && mode < 3);
    const key = mode + '/' + state;
    check(!seen.has(key));
    seen.add(key);
    const palette = clay(book.orders[mode]).bands(state);
    const route = course(palette, mode);
    check(route && Array.isArray(redo) && redo.length <= limit);
    const now = route.trace(moves);
    check(now && route.trace(moves.concat(redo)));
    check(best === null || route.trace(best)?.done);
    check(!now.done || (best && best.length <= moves.length));
    return { mode, state, moves, redo, best };
  });
}

export function routes(book, storage) {
  const record = archive(storage, book, 'beads', {
    fresh: () => [], fits: data => data.length <= capacity, encode: data => data, decode,
  });
  const list = record.data;
  function visit(mode, state) {
    const found = list.find(item => item.mode === mode && item.state === state);
    const entry = found ?? blank(mode, state);
    const game = course(clay(book.orders[mode]).bands(state), mode);
    return run(game, entry, record, () => {
      const index = list.findIndex(item => item.mode === mode && item.state === state);
      if (index >= 0) list.splice(index, 1);
      list.unshift(entry);
      if (list.length > capacity) list.pop();
      record.commit();
    });
  }
  return { visit, list };
}

export function run(game, entry, record, save, rank = moves => moves.length) {
  function play(action) {
    const { moves, redo, best } = entry;
    if (action === 'undo') {
      if (!moves.length) return false;
      redo.unshift(moves.pop());
    } else if (action === 'again') {
      if (!moves.length && !redo.length) return false;
      moves.length = redo.length = 0;
    } else if (action === 'best') {
      if (!best) return false;
      entry.moves = best.slice();
      redo.length = 0;
    } else {
      const dir = action === 'redo' ? redo[0] : action;
      const next = game.trace(moves.concat(dir));
      if (!next) return false;
      if (action === 'redo') redo.shift();
      else redo.length = 0;
      moves.push(dir);
      if (next.done && (!best || rank(moves) < rank(best))) entry.best = moves.slice();
    }
    save();
    return true;
  }
  return { game, entry, play, get status() { return record.mode; } };
}
