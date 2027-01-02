import { trace } from './trace.js';

// Only branch on an unconfigured optic that an active ray has reached.
// Untouched sockets are wildcards: their settings cannot affect the
// solution, and an existing mirror can be left there if supply allows.
export function patterns(board) {
  const values = board.controls.map(() => -1);
  const results = [];
  function visit(placed) {
    const path = trace(board, values);
    if (path.wrong || path.lost.some(Boolean) || path.residual.some(Boolean)) return;
    if (path.received.some((row, i) => row.some((v, c) => v > board.goals[i].required[c]))) return;
    if (path.complete) {
      results.push([...values]);
      return;
    }
    const index = path.pending;
    if (index == null) return;
    const options = board.mode ? [1,2] : placed >= board.limit ? [0] : [0,1,2];
    for (const orientation of options) {
      values[index] = orientation;
      visit(placed + Number(orientation > 0));
    }
    values[index] = -1;
  }
  visit(0);
  return results;
}

function moves(board, current, target) {
  const required = target.filter(v => v > 0).length;
  let spare = board.mode ? Infinity : board.limit - required;
  const extra = [];
  const changes = [];
  target.forEach((v, index) => {
    if (v === -1 && current[index]) extra.push(index);
  });
  // Keep the expensive-to-remove mirrors first.
  const keep = new Set(extra.sort((a, b) => current[a] - current[b]).slice(0, spare));
  target.forEach((v, index) => {
    if (v === -1) v = keep.has(index) ? current[index] : 0;
    if (current[index] === v) return;
    if (board.mode) changes.push({ index, clicks: 1, free: false });
    else changes.push({ index, clicks: (v + 3 - current[index]) % 3, free: v === 0 });
  });
  changes.sort((a, b) => Number(b.free) - Number(a.free));
  return changes.flatMap(c => Array(c.clicks).fill(c.index));
}

export function opticalPlan(board, current, answers) {
  let best = null;
  for (const answer of answers) {
    const plan = moves(board, current, answer);
    if (!best || plan.length < best.length) best = plan;
  }
  return best;
}
