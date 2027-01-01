// Keep immutable snapshots of a drawing, independent of tool selection.
// Each snapshot round-trips through the same parser as imported works.
export function journal({ pack, unpack, initial, restore, save }) {
  const cap = 64;
  let history = [pack(initial)];
  let cursor = 0;
  let active = true;
  const valid = restore?.v === 1 && Object.keys(restore).length === 3 &&
    Array.isArray(restore.history) && restore.history.length > 0 && restore.history.length <= cap &&
    Number.isInteger(restore.cursor) && restore.cursor >= 0 && restore.cursor < restore.history.length &&
    Array.from(restore.history).every(raw => {
      const work = unpack(raw);
      return work && raw === pack(work);
    });
  if (valid) {
    history = restore.history.slice();
    cursor = restore.cursor;
  }
  const readOnly = restore != null && !valid;
  function store() {
    if (!readOnly) save({ v: 1, history: history.slice(), cursor });
    return true;
  }
  return {
    readOnly,
    get state() { return unpack(history[cursor]); },
    get undoable() { return cursor > 0; },
    get redoable() { return cursor < history.length - 1; },
    undo() {
      if (!active || cursor === 0) return false;
      cursor--;
      return store();
    },
    redo() {
      if (!active || cursor + 1 >= history.length) return false;
      cursor++;
      return store();
    },
    add(design) {
      if (!active) return false;
      const code = pack(design);
      if (history[cursor] === code || !unpack(code)) return false;
      history.splice(cursor + 1, Infinity, code);
      if (history.length > cap) history.shift();
      cursor = history.length - 1;
      return store();
    },
    close() { active = false; }
  };
}
