import { floor, replay, delivered, limit, shift } from './floor.js';
import { stages } from './levels.js';

// Minimum pushes are checked against playable routes in the test suite.
export const pars = [2, 4, 4, 10, 5, 7, 14, 8, 11, 12, 9, 12];
export const boards = stages.map(stage => floor(stage.rows));
const key = 'moonware.depot.v1';

export function encode(index, path) {
  if (!boards[index] || !Number.isInteger(index) || !replay(boards[index], path)) return null;
  return 'DEP1/' + index + '/' + path;
}

export function decode(code) {
  if (typeof code !== 'string' || code.length > limit + 9) return null;
  const [prefix, id, path] = code.split('/');
  const index = Number(id);
  if (prefix !== 'DEP1' || encode(index, path) !== code) return null;
  return { index, path };
}

export function result(index, path) {
  const board = boards[index];
  if (!Number.isInteger(index) || !board) return null;
  const state = replay(board, path);
  if (!state || !delivered(board, state)) return null;
  return { path, pushes: state.pushes, moves: state.moves, perfect: state.pushes === pars[index] };
}

function better(next, previous) {
  return !previous || next.pushes < previous.pushes ||
    (next.pushes === previous.pushes && next.moves < previous.moves);
}

function load(storage) {
  try {
    const raw = storage?.getItem(key);
    if (raw && raw.length < 50000) return JSON.parse(raw);
  } catch { /* A denied read does not disable play. */ }
  return null;
}

export function manifest(storage) {
  const data = load(storage);
  const records = boards.map((board, i) => {
    const slot = data?.records?.[i];
    const path = replay(board, slot?.path) ? slot.path : '';
    return { path, best: result(i, slot?.best) };
  });
  let index = Number.isInteger(data?.index) && boards[data.index] ? data.index : 0;
  let session = shift(boards[index], records[index].path);
  let stored = !!storage;
  function save() {
    const record = records[index];
    record.path = session.path;
    const win = result(index, session.path);
    if (win && better(win, record.best)) record.best = win;
    try {
      if (!storage) return;
      storage.setItem(key, JSON.stringify({
        index,
        records: records.map(row => ({ path: row.path, best: row.best?.path })),
      }));
      stored = true;
    } catch { stored = false; }
  }
  function open(id, path) {
    if (!Number.isInteger(id) || !boards[id]) return false;
    const next = shift(boards[id], path === undefined ? records[id].path : path);
    if (!next) return false;
    index = id;
    session = next;
    save();
    return true;
  }
  function play(command, value) {
    if (!['walk', 'apply', 'undo', 'redo'].includes(command) || !session[command](value)) return false;
    save();
    return true;
  }
  function next() {
    for (let i = 1; i <= boards.length; i++) {
      const id = (index + i) % boards.length;
      if (!records[id].best) return id;
    }
    return (index + 1) % boards.length;
  }
  return {
    get index() { return index; },
    get board() { return boards[index]; },
    get state() { return session.state; },
    get path() { return session.path; },
    get canUndo() { return session.canUndo; },
    get canRedo() { return session.canRedo; },
    get stored() { return stored; },
    get complete() { return delivered(boards[index], session.state); },
    get best() { return records[index].best; },
    get records() { return records.map(row => row.best); },
    get code() { return encode(index, session.path); },
    open, play, next,
  };
}

// Inspect a route independently. Scrubbing never submits a score or replaces
// a player's current attempt. The caller chooses whether to adopt a prefix.
export function review(index, path) {
  if (!encode(index, path)) return null;
  const board = boards[index];
  const frames = [board.start];
  const milestones = [0];
  let previous = board.start;
  for (const letter of path) {
    const current = replay(board, letter, previous);
    frames.push(current);
    if (current.pushes !== previous.pushes) milestones.push(current.moves);
    previous = current;
  }
  if (milestones.at(-1) !== path.length) milestones.push(path.length);
  let cursor = 0;
  function seek(i) {
    if (!Number.isInteger(i) || i < 0 || i >= frames.length) return false;
    cursor = i;
    return true;
  }
  return {
    board, index, path, milestones,
    get state() { return frames[cursor]; },
    get prefix() { return path.slice(0, cursor); },
    get position() { return cursor; },
    back() { return seek(milestones.findLast(i => i < cursor)); },
    forward() { return seek(milestones.find(i => i > cursor)); },
    seek,
  };
}
