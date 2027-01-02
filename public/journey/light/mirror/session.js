import { opticalBoard } from './boards.js';
import { adjustOptics, trace, validOptics } from './trace.js';
import { opticalPlan, patterns } from './search.js';
import { adjustScope, alignments, focus, periscope, scopePlan, validScope } from './periscope.js';

export function experiment(mode, level) {
  return mode === 2 ? periscope(level) : opticalBoard(mode, level);
}

function add(board, values, action) {
  return board.mode === 2 ? adjustScope(board, values, action) : adjustOptics(board, values, action);
}

export function observe(board, values) {
  return board.mode === 2 ? focus(board, values) : trace(board, values);
}

const historyLimit = 96;

// Keep a checkpoint and a tail of actual operations. Intermediate solved
// positions cannot occur in a draft because a solve ends that attempt.
export function replay(board, data) {
  if (data?.v !== 1 || data.mode !== board.mode || data.level !== board.level ||
      !Number.isSafeInteger(data.moves) || data.moves < 0 || data.moves > 9000000 ||
      !Array.isArray(data.ops) || data.ops.length > historyLimit || data.moves < data.ops.length ||
      Object.keys(data).some(k => !['v','level','mode','moves','base','ops'].includes(k))) return null;
  const valid = board.mode === 2 ? validScope : validOptics;
  if (!valid(board, data.base) || observe(board, data.base).complete) return null;
  if (data.moves <= historyLimit && !board.start.every((n, i) => data.base[i] === n)) return null;
  const states = [[...data.base]];
  for (const action of data.ops) {
    const { next } = add(board, states.at(-1), action);
    if (!next || observe(board, next).complete) return null;
    states.push(next);
  }
  return states;
}

export function session(board, data, save) {
  const loaded = replay(board, data);
  const readOnly = data != null && !loaded;
  let states = loaded || [[...board.start]];
  let moves = loaded ? data.moves : 0;
  let ops = loaded ? [...data.ops] : [];
  let result = observe(board, states.at(-1));
  let answers = null;
  function record() {
    result = observe(board, states.at(-1));
    if (!readOnly) {
      save(result.complete || !moves ? null : {
        v: 1, level: board.level, mode: board.mode, base: [...states[0]], ops: [...ops], moves
      });
    }
  }
  function act(action) {
    if (result.complete) return { error: 'finished' };
    const change = add(board, states.at(-1), action);
    if (change.next) {
      moves = Math.min(9000000, moves + 1);
      states.push(change.next);
      ops.push(action);
      if (ops.length > historyLimit) {
        ops.shift();
        states.shift();
      }
      record();
    }
    return change;
  }
  function undo() {
    if (!ops.length || result.complete) return false;
    states.pop();
    ops.pop();
    moves = Math.min(9000000, moves + 1);
    record();
    return true;
  }
  function restart() {
    if (result.complete) return false;
    states = [[...board.start]];
    moves = 0;
    ops = [];
    record();
    return true;
  }
  function hint() {
    if (result.complete) return null;
    const values = states.at(-1);
    answers ??= board.mode === 2 ? alignments(board) : patterns(board);
    const plan = board.mode === 2 ? scopePlan(values, answers) : opticalPlan(board, values, answers);
    return plan?.[0] ?? null;
  }
  return {
    board, readOnly, act, undo, restart, hint,
    get result() { return result; },
    get values() { return states.at(-1); },
    get moves() { return moves; },
    get canUndo() { return !result.complete && ops.length > 0; }
  };
}
