import { archive, check } from '../journal/archive.js';
import { limit } from './course.js';
import { code, readCode, review, copyCourse, change } from './pattern.js';
import { run } from './record.js';

const capacity = 8;
function decode(_, value) {
  check(value?.draft === null || (typeof value?.draft === 'string' && readCode(value.draft)));
  check(Array.isArray(value.saved) && value.saved.length <= capacity);
  const seen = new Set();
  const saved = value.saved.map(({ id, moves, redo, best }) => {
    const draft = readCode(id);
    check(draft && code(draft) === id && !seen.has(id));
    seen.add(id);
    const game = review(draft).game;
    check(game && Array.isArray(redo) && redo.length <= limit);
    const state = game.trace(moves);
    check(state && game.trace(moves.concat(redo)));
    check(best === null || game.trace(best)?.done);
    check(!state.done || (best && best.length <= moves.length));
    return { id, moves, redo, best };
  });
  return { draft: value.draft, saved };
}

export function workshop(book, storage, game) {
  const record = archive(storage, book, 'bead-studio', {
    fresh: () => ({ draft: null, saved: [] }), fits: () => true, encode: data => data, decode,
  });
  const { data } = record;
  const past = [], later = [];
  let draft = readCode(data.draft) ?? copyCourse(game);

  function set(next) {
    draft = next;
    data.draft = code(draft);
    record.commit();
    return true;
  }
  function replace(next) {
    if (!next || code(next) === code(draft)) return false;
    past.push(draft);
    if (past.length > 64) past.shift();
    later.length = 0;
    return set(next);
  }
  function back(redo) {
    const [from, to] = redo ? [later, past] : [past, later];
    if (!from.length) return false;
    to.push(draft);
    return set(from.pop());
  }
  function launch() {
    const game = review(draft).game;
    if (!game) return null;
    const id = code(draft);
    const entry = data.saved.find(item => item.id === id) ?? { id, moves: [], redo: [], best: null };
    function save() {
      const index = data.saved.findIndex(item => item.id === id);
      if (index >= 0) data.saved.splice(index, 1);
      data.saved.unshift(entry);
      if (data.saved.length > capacity) data.saved.pop();
      record.commit();
    }
    save();
    return run(game, entry, record, save);
  }
  return {
    get draft() { return draft; },
    get saved() { return data.saved; },
    get mode() { return record.mode; },
    get undoable() { return !!past.length; },
    get redoable() { return !!later.length; },
    edit: (phase, cell, tool) => replace(change(draft, phase, cell, tool)),
    copy: game => replace(copyCourse(game)),
    load(id) {
      const other = readCode(id);
      if (!other || !review(other).game) return false;
      replace(other);
      return true;
    },
    back, launch,
  };
}
