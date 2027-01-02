import { campaign, parseTour, budget, target } from './circuit.js';

// Both sets of bids are revalidated locally. The sender's difficulty
// describes the old result, never the receiving player's spending limit.
export function read(series, code) {
  const data = parseTour(code);
  if (!data || data.index !== series.index) return null;
  const game = campaign(series, data.level);
  if (!game.load(code)) return null;
  return { entries: game.entries, status: game.status(), level: data.level, code };
}

export function project(series, level, entries) {
  if (budget(series, level) === null || entries.length !== series.solutions.length) return null;
  const game = campaign(series, level);
  for (const [i, entry] of entries.entries()) {
    if (!entry) continue;
    const { column, amount } = entry.move;
    if (!game.pick(i, column, amount) || game.entries[i] !== entry) return null;
  }
  return {
    entries: game.entries, status: game.status(), code: game.code(),
    limit: game.limit, goal: game.goal, level,
  };
}

function rank(a, b) {
  const x = a.status, y = b.status;
  return Number(y.complete) - Number(x.complete) ||
    y.wins - x.wins || x.short - y.short ||
    y.lead - x.lead || x.spend - y.spend ||
    a.changed - b.changed;
}

export function combinations(series, level, first, second) {
  const variants = new Map();
  const count = first.entries.length;
  for (let mask = 0; mask < 2 ** count; mask++) {
    const picks = first.entries.map((entry, i) => mask & (1 << i) ? second.entries[i] : entry);
    const scenario = project(series, level, picks);
    if (!scenario || variants.has(scenario.code)) continue;
    const changed = picks.filter((entry, i) => entry !== first.entries[i]).length;
    variants.set(scenario.code, { ...scenario, changed, mask });
  }
  return [...variants.values()].sort(rank);
}

// Look beyond the two envelopes only when asked for a repair. Find every
// smallest set of galleries that must be reopened for a feasible finish.
export function repairs(series, plan) {
  const occupied = plan.entries.flatMap((entry, i) => entry ? [i] : []);
  let shortest = Infinity;
  const options = [];
  for (let mask = 0; mask < 2 ** occupied.length; mask++) {
    const dropped = occupied.filter((_, i) => mask & (1 << i));
    if (dropped.length > shortest) continue;
    const locked = plan.entries.map((entry, i) => dropped.includes(i) ? null : entry);
    const best = target(series, plan.level, locked);
    if (!best) continue;
    if (dropped.length < shortest) {
      options.length = 0;
      shortest = dropped.length;
    }
    const fixed = project(series, plan.level, best.entries);
    options.push({ ...fixed, dropped, changed: dropped.length });
  }
  return options.sort(rank);
}

export function contrast(series, a, b) {
  return series.solutions.map(({ puzzle }, i) => {
    const left = a.entries[i];
    const right = b.entries[i];
    const reactions = [];
    if (left && right && left !== right) {
      const stop = Math.min(left.trial.state.round, right.trial.state.round);
      for (let j = puzzle.turn; j < stop; j++) {
        const from = left.trial.state.history[j];
        const to = right.trial.state.history[j];
        const lots = [];
        for (const [k, lot] of from.lots.entries()) {
          const next = to.lots[k];
          if (lot.price !== next.price || lot.winner !== next.winner) {
            lots.push({ id: lot.id, from: lot, to: next });
          }
        }
        const bidders = from.bids.flatMap((bids, seat) => {
          if (!seat || bids.every((n, k) => n === to.bids[seat][k])) return [];
          return [{ seat, from: bids, to: to.bids[seat] }];
        });
        if (lots.length || bidders.length) reactions.push({ round: j, lots, bidders });
      }
    }
    const delta = (right?.move.amount ?? 0) - (left?.move.amount ?? 0);
    const lead = left?.result && right?.result ? right.result.margin - left.result.margin : null;
    return { i, left, right, delta, lead, reactions, equal: left === right };
  });
}

export function workshop(game, offered) {
  const { series, level } = game;
  const origin = game.code();
  const first = read(series, origin);
  const second = read(series, offered);
  if (!second) return null;
  const rows = combinations(series, level, first, second);
  let selection = rows.find(item => item.code === origin);
  const history = [selection];
  let cursor = 0;
  function choose(row) {
    if (!row || row === selection) return false;
    history.splice(cursor + 1);
    history.push(row);
    if (history.length > 32) history.shift();
    cursor = history.length - 1;
    selection = row;
    return true;
  }
  function move(offset) {
    if (!history[cursor + offset]) return false;
    cursor += offset;
    selection = history[cursor];
    return true;
  }
  return {
    first, second, rows,
    differences: contrast(series, first, second),
    get current() { return selection; },
    get stale() { return game.code() !== origin; },
    get canUndo() { return cursor > 0; },
    get canRedo() { return cursor + 1 < history.length; },
    undo() { return move(-1); },
    redo() { return move(1); },
    select(code) { return choose(rows.find(item => item.code === code)); },
    toggle(index) {
      if (!Number.isInteger(index) || !series.solutions[index]) return false;
      const entries = selection.entries.slice();
      entries[index] = entries[index] === first.entries[index] ? second.entries[index] : first.entries[index];
      const plan = project(series, level, entries);
      return choose(rows.find(row => row.code === plan.code));
    },
    budgets() {
      return [0, 1, 2].map(i => project(series, i, selection.entries));
    },
    fixes() { return repairs(series, selection); },
    apply() {
      if (game.code() !== origin || selection.code === origin) return false;
      return game.load(selection.code);
    },
  };
}
