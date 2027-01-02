import { archive, check } from '../journal/archive.js';
import { budget, duet } from './duet.js';
import { code, readCode, copyCourse, review } from './pattern.js';
import { run } from './record.js';

const capacity = 8;
function decode(_, data) {
  check(Array.isArray(data) && data.length <= capacity);
  const seen = new Set();
  return data.map(({ id, first, second, mirror, moves, redo, best }) => {
    const draft = readCode(id);
    check(draft && code(draft) === id);
    const source = review(draft).game;
    const board = source && duet(source, first, second, mirror);
    const key = [id, first, second, mirror].join('/');
    check(board && !seen.has(key));
    seen.add(key);
    const state = board.trace(moves);
    check(state && Array.isArray(redo) && redo.length <= budget && board.trace(moves.concat(redo)));
    const record = best === null ? null : board.trace(best);
    check(best === null || record?.done);
    check(!state.done || (record && record.spent <= state.spent));
    return { id, first, second, mirror, moves, redo, best };
  });
}

export function pairs(book, storage) {
  const record = archive(storage, book, 'duet', {
    fresh: () => [], fits: () => true, encode: data => data, decode,
  });
  const list = record.data;
  function pair(source, first, second, mirror) {
    const game = duet(source, first, second, mirror);
    if (!game) return null;
    const id = code(copyCourse(source));
    const entry = list.find(e => e.id === id && e.first === first && e.second === second && e.mirror === mirror)
      ?? { id, first, second, mirror, moves: [], redo: [], best: null };
    function save() {
      const index = list.indexOf(entry);
      if (index >= 0) list.splice(index, 1);
      list.unshift(entry);
      if (list.length > capacity) list.pop();
      record.commit();
    }
    return run(game, entry, record, save, moves => game.trace(moves).spent);
  }
  return { list, pair };
}
