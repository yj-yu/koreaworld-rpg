import { flow, rotate, turnCount } from './water.js';
import { begin, planner } from './planner.js';

const maxCommands = 640;
const WATER = -1;

function fresh(garden) {
  return {
    board: garden.plan.initial, dawn: garden.plan.initial, calendar: begin(garden),
    log: [], turns: 0, waste: 0, complete: false
  };
}

function transition(garden, solver, state, action) {
  if (state.complete) return null;
  if (action !== WATER) {
    if (!garden.plan.editable.includes(action)) return null;
    const board = state.board.slice();
    board[action] = rotate(board[action]);
    return { ...state, board, turns: state.turns + 1 };
  }
  const { wet } = flow(garden.plan, state.board);
  const { next } = solver.check(state.calendar, wet);
  if (!next) return null;
  const extra = state.turns - turnCount(garden.plan, state.dawn, state.board);
  return {
    board: state.board, dawn: state.board, calendar: next,
    log: [...state.log, wet], turns: 0, waste: state.waste + extra,
    complete: next.left.every(n => n === 0)
  };
}

// Persist commands, not claims about harvests, scores or unlocked rewards.
// Replaying through the normal transitions validates both undo and redo.
function restore(garden, solver, level, data) {
  if (data?.v !== 1 || data.level !== level ||
      !Array.isArray(data.actions) || data.actions.length > maxCommands ||
      !Number.isInteger(data.cursor) || data.cursor < 0 ||
      data.cursor > data.actions.length) return null;
  const frames = [fresh(garden)];
  for (const action of data.actions) {
    const frame = transition(garden, solver, frames.at(-1), action);
    if (!frame) return null;
    frames.push(frame);
  }
  return { frames, actions: data.actions.slice(), cursor: data.cursor };
}

export function gardenSession(garden, level, data, save) {
  const solver = planner(garden);
  let history = restore(garden, solver, level, data) ??
    { frames: [fresh(garden)], actions: [], cursor: 0 };
  let target = null;

  function current() {
    return history.frames[history.cursor];
  }

  function persist() {
    save({ v: 1, level, actions: history.actions.slice(), cursor: history.cursor });
  }

  function apply(action, guided = false) {
    if (history.cursor >= maxCommands) return false;
    const next = transition(garden, solver, current(), action);
    if (!next) return false;
    if (action === WATER || !guided) target = null;
    history.actions.splice(history.cursor, Infinity, action);
    history.cursor++;
    history.frames.splice(history.cursor, Infinity, next);
    persist();
    return true;
  }

  function review(cursor) {
    if (cursor === history.cursor || cursor < 0 || cursor >= history.frames.length) return;
    target = null;
    history.cursor = cursor;
    persist();
  }

  return {
    get state() { return current(); },
    get moves() { return history.cursor; },
    get limit() { return history.cursor >= maxCommands; },
    get canRedo() { return history.cursor < history.actions.length; },
    get result() {
      const { complete, waste } = current();
      return complete ? { score: Math.max(60, 100 - 2 * waste), moves: history.cursor } : null;
    },
    preview() {
      const { board, calendar } = current();
      const water = flow(garden.plan, board);
      return { ...water, ...solver.check(calendar, water.wet) };
    },
    rotate(tile) {
      if (tile === WATER) return false;
      return apply(tile);
    },
    water() { return apply(WATER); },
    undo() { review(history.cursor - 1); },
    redo() { review(history.cursor + 1); },
    dawn() { review(history.cursor - current().turns); },
    restart() {
      // Keep the entire prior walk through the calendar available via redo.
      review(0);
    },
    hint() {
      const { board, calendar, complete } = current();
      if (complete || history.cursor >= maxCommands) return null;
      if (!target) target = solver.advice(calendar, board);
      if (!target) return null;
      const tile = garden.plan.editable.find(i => target.board[i] !== board[i]);
      return { tile: tile ?? WATER, mask: target.mask };
    },
    follow() {
      const step = this.hint();
      return step ? apply(step.tile, true) : false;
    }
  };
}
