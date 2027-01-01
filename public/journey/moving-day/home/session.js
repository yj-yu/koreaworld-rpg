import { visitSession, walkingPlan } from './tour.js';
import { candidate, survey } from './floor.js';
import { stepToward, suggestion } from './guide.js';

const historyLimit = 32;

function restore(stage, raw, level) {
  if (raw?.v !== 1 || raw.level !== level || !Array.isArray(raw.frames) ||
      !raw.frames.length || raw.frames.length > historyLimit ||
      !Number.isInteger(raw.cursor) || raw.cursor < 0 || raw.cursor >= raw.frames.length ||
      !Number.isSafeInteger(raw.moves) || raw.moves < raw.frames.length - 1 ||
      raw.moves > 999999) return null;
  const frames = [];
  for (const board of raw.frames) {
    if (!Array.isArray(board) || board.length !== stage.items.length) return null;
    const clean = [];
    for (const item of board) {
      if (item === null) clean.push(null);
      else if (Array.isArray(item) && item.length === 2 &&
               Number.isInteger(item[0]) && Number.isInteger(item[1])) clean.push([...item]);
      else return null;
    }
    const view = survey(stage, clean);
    if (view.error || view.count > raw.moves) return null;
    frames.push(clean);
  }
  return { frames, cursor: raw.cursor, moves: raw.moves };
}

export function session(stage, level, data, save) {
  const empty = stage.items.map(() => null);
  const recovered = restore(stage, data, level);
  const { frames } = recovered ?? { frames: [empty] };
  let cursor = recovered?.cursor ?? 0;
  let moves = recovered?.moves ?? 0;
  let target = null;
  let view = survey(stage, frames[cursor]);
  let visit = recovered ? data.visit : null;
  let walk = null;
  function write() {
    // Avoid leaking the mutable history to the caller's save implementation.
    save({ v: 1, level, frames: frames.slice(), cursor, moves, visit });
  }
  function persist() {
    view = survey(stage, frames[cursor]);
    visit = null;
    walk = null;
    write();
  }
  function tour() {
    if (!view.complete) return null;
    if (!walk) {
      const plan = walkingPlan(stage, level, view);
      const visitor = visitSession(plan, visit, next => {
        if (walk?.visitor !== visitor) return;
        visit = next;
        write();
      });
      walk = { plan, visitor };
    }
    return walk;
  }
  function append(board) {
    frames.splice(cursor + 1, Infinity, board);
    if (frames.length > historyLimit) frames.shift();
    cursor = frames.length - 1;
    moves = Math.min(999999, moves + 1);
    persist();
  }
  return {
    tour,
    get board() { return frames[cursor]; },
    get view() { return view; },
    get moves() { return moves; },
    get canUndo() { return cursor > 0; },
    get canRedo() { return cursor < frames.length - 1; },
    get result() {
      if (!view.complete) return null;
      const base = Math.max(60, 100 - 2 * Math.max(0, moves - stage.items.length));
      return { score: Math.min(100, base + tour().visitor.bonus), moves };
    },
    preview(i, tile, turn) {
      return candidate(stage, frames[cursor], i, tile, turn);
    },
    place(i, tile, turn) {
      const move = candidate(stage, frames[cursor], i, tile, turn);
      if (!move.error) append(move.board);
      return move;
    },
    hint() {
      if (view.complete) return null;
      const board = frames[cursor];
      const action = target ? stepToward(stage, board, target) : suggestion(stage, board);
      target = action?.target;
      return action;
    },
    undo() {
      if (cursor <= 0) return;
      cursor--;
      persist();
    },
    redo() {
      if (cursor >= frames.length - 1) return;
      cursor++;
      persist();
    },
    reset() {
      target = null;
      if (view.count) append(empty);
    }
  };
}
