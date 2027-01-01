import { hang, suggest } from './curtain.js';

const bound = 80;
const equal = (a, b) => a.every((v, i) => v === b[i]);

function legal(before, after) {
  return after.some((id, i) => id !== before[i] && equal(hang(before, i, id), after));
}

function recover(model, level, draft) {
  if (draft?.version !== 1 || draft.level !== level || Object.keys(draft).length !== 5 ||
      !Array.isArray(draft.boards) || !draft.boards.length || draft.boards.length > bound ||
      !Number.isSafeInteger(draft.offset) || draft.offset < 0 || draft.offset > 1000000 ||
      !Number.isInteger(draft.cursor) || draft.cursor < 0 || draft.cursor >= draft.boards.length) return null;
  const boards = [];
  for (const board of draft.boards) {
    if (!model.valid(board)) return null;
    const view = model.read(board);
    if (view.solved) return null;
    if (boards.length ? !legal(boards.at(-1), board) : view.filled > draft.offset) return null;
    boards.push(board.slice());
  }
  return { boards, cursor: draft.cursor, offset: draft.offset };
}

export function session(model, level, restore, save, finish) {
  const recovered = recover(model, level, restore);
  const readOnly = restore != null && !recovered;
  const initial = () => ({ boards: [model.start.slice()], cursor: 0, offset: 0 });
  let history = recovered || initial();
  let closed = false, finished = false;
  const state = () => history.boards[history.cursor];
  function persist() {
    if (!readOnly) save({
      version: 1, level, offset: history.offset, cursor: history.cursor,
      boards: history.boards.map(b => b.slice())
    });
    return true;
  }
  function seek(step) {
    const index = history.cursor + step;
    if (finished || closed || index < 0 || index >= history.boards.length) return false;
    history.cursor = index;
    return persist();
  }
  return {
    readOnly,
    get board() { return state().slice(); },
    get moves() { return history.offset + history.cursor; },
    get finished() { return finished; },
    get undoable() { return history.cursor > 0 && !finished; },
    get redoable() { return history.cursor + 1 < history.boards.length && !finished; },
    undo() { return seek(-1); },
    redo() { return seek(1); },
    restart() {
      if (finished || closed) return false;
      history = initial();
      if (!readOnly) save(null);
      return true;
    },
    hint() { return finished || closed ? null : suggest(model, state()); },
    commit(hook, id) {
      if (closed || finished || !Number.isInteger(hook) || !model.projections[hook]?.has(id)) return false;
      const next = hang(state(), hook, id);
      if (equal(next, state())) return false;
      history.boards.splice(history.cursor + 1, Infinity, next);
      if (history.boards.length > bound) {
        history.boards.shift();
        history.offset++;
      }
      history.cursor = history.boards.length - 1;
      if (!model.read(next).solved) return persist();
      finished = true;
      if (!readOnly) {
        save(null);
        finish({ moves: history.offset + history.cursor });
      }
      return true;
    },
    close() { closed = true; }
  };
}
