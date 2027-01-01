import { advice, rotate, trace } from './rays.js';

const limit = 400;

function restore(plan, data, level) {
  if (data?.v !== 1 || data.level !== level ||
      !Array.isArray(data.moves) || data.moves.length > limit ||
      !Number.isInteger(data.index) || data.index < 0 || data.index > data.moves.length) return null;
  const history = [plan.cells];
  for (const tile of data.moves) {
    if (!plan.controls.includes(tile)) return null;
    const board = history.at(-1);
    if (trace(plan, board, false).complete) return null;
    history.push(rotate(board, tile));
  }
  return { history, moves: data.moves.slice(), index: data.index };
}

export function lanternSession(plan, level, data, save) {
  const { history, moves, index } = restore(plan, data, level) ??
    { history: [plan.cells], moves: [], index: 0 };
  let cursor = index;
  let view = trace(plan, history[cursor]);
  function seek(to) {
    if (!Number.isInteger(to) || to < 0 || to >= history.length || to === cursor) return false;
    cursor = to;
    view = trace(plan, history[cursor]);
    save({ v: 1, level, moves: moves.slice(), index: cursor });
    return true;
  }
  return {
    get board() { return history[cursor]; },
    get view() { return view; },
    get moves() { return cursor; },
    get canRedo() { return cursor < moves.length; },
    get full() { return cursor >= limit; },
    get result() {
      if (!view.complete) return null;
      const optimal = advice(plan, plan.cells).length;
      return { score: Math.max(60, 100 - 3 * (cursor - optimal)), moves: cursor };
    },
    turn(tile) {
      if (!plan.controls.includes(tile) || view.complete || cursor >= limit) return false;
      moves.splice(cursor, Infinity, tile);
      history.splice(cursor + 1, Infinity, rotate(history[cursor], tile));
      return seek(cursor + 1);
    },
    undo() { return seek(cursor - 1); },
    redo() { return seek(cursor + 1); },
    reset() { return seek(0); },
    hint() {
      if (view.complete || cursor >= limit) return null;
      const path = advice(plan, history[cursor]);
      if (!path?.length) return null;
      const tile = path.find(i => view.light[i]) ?? path[0];
      return { tile, turns: path.length, next: rotate(history[cursor], tile)[tile] };
    }
  };
}
