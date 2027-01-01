import { archive, check } from '../journal/archive.js';
import { compatible, puzzle, size } from './grid.js';
import { pack, expand, compare } from './exchange.js';

const capacity = 8, history = 96;
function decode(_, list) {
  check(Array.isArray(list) && list.length <= capacity);
  const seen = new Set();
  return list.map(({ id, turn, cursor, pages }) => {
    const game = puzzle(id, turn);
    check(game && id === game.id && !seen.has(id + turn));
    seen.add(id + turn);
    check(Array.isArray(pages) && pages.length > 0 && pages.length <= history + 1);
    check(Number.isInteger(cursor) && cursor >= 0 && cursor < pages.length);
    pages.forEach((page, index) => {
      check(compatible(game, expand(page)) && page !== pages[index - 1]);
    });
    return { id, turn, cursor, pages };
  });
}

export function notebook(book, storage) {
  const store = archive(storage, book, 'light', {
    fresh: () => [], encode: list => list, decode, fits: () => true,
  });
  const list = store.data;
  function visit(game) {
    const { id, turn } = game;
    const item = list.find(row => row.id === id && row.turn === turn)
      ?? { id, turn, cursor: 0, pages: [pack(game.initial)] };
    function current() { return expand(item.pages[item.cursor]); }
    function write() {
      const index = list.indexOf(item);
      if (index >= 0) list.splice(index, 1);
      list.unshift(item);
      if (list.length > capacity) list.pop();
      store.commit();
      return true;
    }
    function replace(next) {
      if (!compatible(game, next) || next === current()) return false;
      item.pages.splice(item.cursor + 1, Infinity, pack(next));
      if (item.pages.length > history + 1) item.pages.shift();
      item.cursor = item.pages.length - 1;
      return write();
    }
    function mark(i, value) {
      if (!Number.isInteger(i) || i < 0 || i >= size || !['?', '0', '1'].includes(value)) return false;
      const marks = current();
      return replace(marks.slice(0, i) + value + marks.slice(i + 1));
    }
    // A preview has to be reconfirmed if a mark changes underneath it.
    function preview(packet) {
      const before = current();
      const diff = compare(game, before, packet);
      if (!diff) return null;
      return {
        ...diff,
        accept: choices => before === current() && replace(diff.resolve(choices)),
      };
    }
    return {
      game, mark, preview,
      get marks() { return current(); },
      get mode() { return store.mode; },
      get undoable() { return item.cursor > 0; },
      get redoable() { return item.cursor + 1 < item.pages.length; },
      undo() {
        if (!item.cursor) return false;
        item.cursor--;
        return write();
      },
      redo() {
        if (item.cursor + 1 === item.pages.length) return false;
        item.cursor++;
        return write();
      },
      reset: () => replace(game.initial),
    };
  }
  return { list, visit };
}
