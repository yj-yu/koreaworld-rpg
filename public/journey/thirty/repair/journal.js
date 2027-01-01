import { dispatch, exercise } from './fleet.js';
import { audit, solve } from './planning.js';

function restore(day, data) {
  if (data?.v !== 1 || data.level !== day.level || data.hold !== day.hold ||
      !Number.isSafeInteger(data.undos) || data.undos < 0 || data.undos > 99999 ||
      !Array.isArray(data.keys) || data.keys.length > day.limit ||
      Object.keys(data).some(key => !['v', 'level', 'hold', 'undos', 'keys'].includes(key))) return null;
  let runs = [];
  for (const key of data.keys) {
    if (audit(day, runs).done) return null;
    const result = dispatch(day, runs, key);
    if (result.error) return null;
    runs = result.runs;
  }
  return runs;
}

export function controlRoom(level, hold, data, save) {
  const day = exercise(level, hold);
  const restored = restore(day, data);
  const practice = data != null && !restored;
  let runs = restored || [];
  let undos = restored ? data.undos : 0;
  let status = audit(day, runs);
  function record() {
    status = audit(day, runs);
    if (!practice) save({ v: 1, level, hold, undos, keys: runs.map(run => run.key) });
  }
  function propose(key) {
    if (status.done) return { error: 'done' };
    const trial = dispatch(day, runs, key);
    return trial.error ? trial : { ...trial, audit: audit(day, trial.runs) };
  }
  function commit(key) {
    const trial = propose(key);
    if (!trial.error) {
      runs = trial.runs;
      record();
    }
    return trial;
  }
  function undo() {
    if (!runs.length) return false;
    runs = runs.slice(0, -1);
    undos = Math.min(99999, undos + 1);
    record();
    return true;
  }
  function hint() {
    if (status.done) return null;
    return solve(day, runs)?.[0]?.key || 'undo';
  }
  return {
    day, practice, propose, commit, undo, hint,
    get runs() { return runs; },
    get status() { return status; },
    get result() {
      return status.done ? { moves: runs.length + undos, seconds: status.end } : null;
    }
  };
}
