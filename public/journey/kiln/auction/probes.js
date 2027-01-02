import { valid } from './sale.js';
import { edit, same, rate, intervals, differences } from './revision.js';

export function options(branch, index, mode) {
  const state = branch.before[index];
  if (!state || !Number.isInteger(index)) return [];
  const current = branch.bids[index];
  const cutoffs = intervals(state);
  const variants = [];
  const add = (row, column) => {
    if (same(current, row) || !valid(state, 0, row)) return;
    variants.push({ row, column });
  };
  if (mode === 'single') {
    for (const [column, { lot }] of cutoffs.entries()) {
      const available = state.accounts[0].balance - current.reduce((sum, n, i) => i === column ? sum : sum + n, 0);
      for (let amount = 0; amount <= available; amount++) {
        if (amount && amount < lot.reserve) continue;
        const row = current.slice();
        row[column] = amount;
        add(row, column);
      }
    }
  } else if (mode === 'minimum') {
    // Test all affordable subsets at the exact winning threshold. In a
    // second-price sale, a losing bid can change an opponent's payment;
    // therefore these eight cases do not exhaust every possible strategy.
    for (let mask = 0; mask < 8; mask++) {
      const row = cutoffs.map(({ amount }, i) => mask & (1 << i) ? amount : 0);
      add(row, null);
    }
  }
  return variants;
}

function rank(a, b) {
  return a.player.rank - b.player.rank || b.margin - a.margin ||
    b.player.total - a.player.total || b.player.balance - a.player.balance;
}

export function ordered(rows, sort) {
  if (sort === 'balance') return rows.slice().sort((a, b) => b.player.balance - a.player.balance || rank(a, b));
  if (sort === 'score') return rows.slice().sort((a, b) => b.player.total - a.player.total || rank(a, b));
  if (sort === 'impact') return rows.slice().sort((a, b) => b.changes - a.changes || rank(a, b));
  return rows.slice().sort(rank);
}

export function* explore(original, branch, index, mode, tail) {
  const candidates = options(branch, index, mode);
  const cache = new Map();
  const rows = [], paused = [];
  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];
    const test = edit(original, branch, index, candidate.row, tail);
    if (!test) return null;
    if (test.paused) {
      paused.push({ ...candidate, round: test.state.round, short: test.short });
    } else {
      const worker = rate(original, test, cache);
      let step = worker.next();
      while (!step.done) {
        yield { done: i, count: candidates.length };
        step = worker.next();
      }
      const { player, margin } = step.value;
      const change = differences(original, test);
      rows.push({
        ...candidate, player, margin,
        changes: change.changes, reactions: change.reactions,
        prices: test.state.history[index].lots.map(lot => lot.price),
        owners: test.state.history[index].lots.map(lot => lot.winner),
      });
    }
    yield { done: i + 1, count: candidates.length };
  }
  return { rows: ordered(rows, 'rank'), paused };
}

// Independent job per panel. A stale scan may finish a batch but must
// never replace the output or bind a result to a newly selected turn.
export function runner(root, signal) {
  let active;
  function cancel() {
    if (active) cancelAnimationFrame(active.frame);
    active = null;
  }
  function start(worker, progress, finish, interrupted) {
    cancel();
    const job = {};
    active = job;
    function tick() {
      if (active !== job) return;
      if (signal.aborted || !root.isConnected || root.closest('[hidden],details:not([open])')) {
        cancel();
        interrupted?.();
        return;
      }
      const begin = performance.now();
      let row;
      do row = worker.next(); while (!row.done && performance.now() - begin < 5);
      if (row.done) {
        active = null;
        finish(row.value);
      } else {
        progress(row.value);
        job.frame = requestAnimationFrame(tick);
      }
    }
    job.frame = requestAnimationFrame(tick);
  }
  return { start, cancel };
}
