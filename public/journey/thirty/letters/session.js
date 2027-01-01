import { archive, check, nextClue, place } from './archive.js';

const limit = 256;
function empty(file) {
  return { frames: [file.cards.map(() => null)], actions: [], cursor: 0, id: file.order[0], checked: false };
}

function recover(data, file) {
  if (data?.v !== 1 || data.level !== file.level || data.hold !== file.hold ||
      !Number.isInteger(data.id) || !file.cards[data.id] || typeof data.checked !== 'boolean' ||
      !Array.isArray(data.actions) || data.actions.length > limit ||
      !Number.isInteger(data.cursor) || data.cursor < 0 || data.cursor > data.actions.length) return null;
  const log = empty(file);
  for (const move of data.actions) {
    if (!Array.isArray(move) || move.length !== 2) return null;
    const board = place(log.frames.at(-1), move[0], move[1]);
    if (!board) return null;
    log.actions.push([...move]);
    log.frames.push(board);
  }
  log.cursor = data.cursor;
  log.id = data.id;
  log.checked = data.checked && !log.frames[log.cursor].includes(null);
  return log;
}

export function journal(level, hold, data, save) {
  const file = archive(level, hold);
  let state = recover(data, file);
  const fields = ['v', 'level', 'hold', 'id', 'checked', 'actions', 'cursor'];
  const readOnly = data != null && (!state || Object.keys(data).some(key => !fields.includes(key)));
  if (!state) state = empty(file);
  const board = () => state.frames[state.cursor];
  function write() {
    const { id, checked, actions, cursor } = state;
    if (!readOnly) save({ v: 1, level, hold, id, checked, actions: actions.slice(), cursor });
    return true;
  }
  function seek(to) {
    if (to < 0 || to >= state.frames.length || state.cursor === to) return false;
    const id = state.actions[Math.min(to, state.cursor)][0];
    state.cursor = to;
    state.id = id;
    state.checked = false;
    return write();
  }
  return {
    file, readOnly,
    get card() { return file.cards[state.id]; },
    get board() { return board(); },
    get checked() { return state.checked; },
    get moves() { return state.cursor; },
    get limit() { return state.cursor === limit; },
    get canRedo() { return state.cursor < state.actions.length; },
    get result() {
      if (!state.checked || readOnly) return null;
      return { moves: state.cursor, seconds: check(file, board()).seconds };
    },
    select(id) {
      if (!Number.isInteger(id) || !file.cards[id] || state.id === id) return false;
      state.id = id;
      return write();
    },
    place(slot, id = state.id) {
      if (state.cursor >= limit) return false;
      const next = place(board(), id, slot);
      if (!next) return false;
      state.actions.splice(state.cursor, Infinity, [id, slot]);
      state.frames.splice(state.cursor + 1, Infinity, next);
      state.cursor++;
      state.checked = false;
      state.id = file.order.find(n => !next.includes(n)) ?? id;
      return write();
    },
    undo() { return seek(state.cursor - 1); },
    redo() { return seek(state.cursor + 1); },
    reset() { return seek(0); },
    hint() {
      if (state.cursor >= limit) return null;
      return nextClue(file, board(), state.id);
    },
    verify() {
      if (board().includes(null)) return false;
      state.checked = true;
      return write();
    }
  };
}
