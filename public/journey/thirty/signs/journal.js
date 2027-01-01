import { hall } from './halls.js';
import { edit, signKey, simulate, solve } from './simulation.js';

// Keep the latest edits and a checkpoint of the earlier board. Both
// are validated through edit(), so durations and arrivals are derived.
const maxEdits = 96;

export function restore(board, hold, data) {
  if (data?.v !== 1 || data.level !== board.level || data.hold !== hold ||
      !Number.isSafeInteger(data.count) || data.count < 0 || data.count > 900000 ||
      !Array.isArray(data.base) || data.base.length > board.budget ||
      !Array.isArray(data.log) || data.log.length > maxEdits ||
      data.count < data.base.length + data.log.length ||
      Object.keys(data).some(k => !['v','level','hold','base','log','count'].includes(k))) return null;
  let start = [];
  for (const key of data.base) {
    const result = edit(board, start, key);
    if (result.signs?.length !== start.length + 1) return null;
    start = result.signs;
  }
  const layouts = [start];
  for (const key of data.log) {
    const result = edit(board, layouts.at(-1), key);
    if (!result.signs) return null;
    layouts.push(result.signs);
  }
  return layouts;
}

export function wayfinding(level, hold, data, save) {
  return boardSession(hall(level), hold, data, save);
}

export function boardSession(board, hold, data, save) {
  const { level } = board;
  const restored = restore(board, hold, data);
  const practice = data != null && !restored;
  const layouts = restored || [[]];
  const log = restored ? [...data.log] : [];
  let count = restored ? data.count : 0;
  let report = simulate(board, layouts.at(-1), hold);
  let suggestion;

  function record() {
    count = Math.min(900000, count + 1);
    report = simulate(board, layouts.at(-1), hold);
    suggestion = null;
    if (!practice) save({
      v: 1, level, hold, count, log: [...log],
      base: layouts[0].map(s => signKey(s.node, s.goal, s.to))
    });
  }
  function place(key) {
    const result = edit(board, layouts.at(-1), key);
    if (result.signs) {
      layouts.push(result.signs);
      log.push(key);
      if (log.length > maxEdits) {
        layouts.shift();
        log.shift();
      }
      record();
    }
    return result;
  }
  function undo() {
    if (!log.length) return false;
    layouts.pop();
    log.pop();
    record();
    return true;
  }
  function hint() {
    if (report.done) return null;
    if (suggestion) return suggestion;
    const solution = solve(board, layouts.at(-1), hold);
    if (solution) suggestion = solution.keys[0];
    else {
      // Clearing the last blocking fork also works when the previous
      // edit is older than the undo window.
      const blocked = report.paths.find(p => p.reason !== 'unsigned' && p.reason !== 'arrived');
      const lastFork = blocked?.steps.filter(s => board.forks.includes(s.edge.from)).at(-1);
      const from = blocked?.blocked?.from;
      const node = board.forks.includes(from) ? from : lastFork?.edge.from ?? layouts.at(-1).at(-1)?.node;
      suggestion = 'clear.' + node;
    }
    return suggestion;
  }
  return {
    place, undo, hint, practice, board, hold,
    get canUndo() { return !!log.length; },
    get signs() { return layouts.at(-1); },
    get report() { return report; },
    get result() { return report.done ? { moves: count, seconds: report.seconds } : null; }
  };
}
