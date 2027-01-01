import { apply, complete, openWorkshop, summary } from './engine.js';
import { shift } from './shifts.js';
import { solve } from './solver.js';

function validCounter(value) {
  return Number.isSafeInteger(value) && value >= 0 && value <= 999000;
}

export function restore(day, data) {
  if (data?.version !== 1 || data.level !== day.level || !Array.isArray(data.log)
    || data.log.length > day.limit || !validCounter(data.hints) || !validCounter(data.undos)) return null;
  const states = [openWorkshop(day)];
  for (const key of data.log) {
    const { state } = apply(states.at(-1), key);
    if (!state) return null;
    states.push(state);
  }
  return states;
}

export function session(level, data, save) {
  const day = shift(level);
  const history = restore(day, data);
  const readOnly = data != null && !history;
  const states = history || [openWorkshop(day)];
  const log = history ? [...data.log] : [];
  let hints = history ? data.hints : 0;
  let undos = history ? data.undos : 0;
  let path = null;
  let revealed = false;

  function persist() {
    if (!readOnly) save({ version: 1, level, log: [...log], hints, undos });
  }
  function undo() {
    if (!log.length) return false;
    states.pop();
    log.pop();
    undos = Math.min(999000, undos + 1);
    path = null;
    revealed = false;
    persist();
    return true;
  }
  function play(key) {
    const result = apply(states.at(-1), key);
    if (result.state) {
      states.push(result.state);
      log.push(key);
      path = key === path?.[0] ? path.slice(1) : null;
      revealed = false;
      persist();
    }
    return result;
  }
  function hint() {
    if (complete(states.at(-1))) return null;
    if (!revealed) {
      path ??= solve(states.at(-1), log);
      hints = Math.min(999000, hints + 1);
      revealed = true;
      persist();
    }
    return path?.[0] || 'undo';
  }
  return {
    get state() { return states.at(-1); },
    get report() {
      const state = states.at(-1);
      const stats = summary(state);
      const score = Math.max(10, 100 - 5 * stats.late - hints * 2 - undos);
      return { ...stats, hints, undos, score, moves: log.length + undos };
    },
    get result() {
      if (!complete(states.at(-1))) return null;
      const { score, moves } = this.report;
      return { score, moves };
    },
    get depth() { return log.length; },
    hint, play, undo, readOnly
  };
}
