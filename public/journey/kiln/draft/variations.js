import { copyPlan, exchange, policies, simulate, validPlan } from './counterplay.js';

function changed(plan, reference) {
  return plan.tickets.flatMap((token, round) => {
    const fields = [];
    if (token !== reference.tickets[round]) fields.push('tickets');
    if (plan.cells[round] !== reference.cells[round]) fields.push('cells');
    if (plan.pieces[round] !== reference.pieces[round]) fields.push('pieces');
    return fields.length ? [{ round, fields }] : [];
  });
}

export function compare(archive, plan) {
  const original = copyPlan(archive, plan.seat);
  const baseline = simulate(archive, original);
  const branch = simulate(archive, plan);
  if (!branch) return null;
  const edits = changed(plan, original);
  const changes = branch.days.map((day, round) => {
    const before = baseline.days[round];
    return {
      round, edited: edits.some(edit => edit.round === round),
      carried: before.carry !== day.carry,
      reordered: before.order.some((id, i) => day.order[i] !== id),
      altered: day.order.filter(id => day.picks[id].changed),
      substituted: day.order.filter(id => day.picks[id].substituted),
      gains: day.totals.map((n, i) => n - before.totals[i]),
    };
  });
  return { baseline, branch, changes, edits };
}

export function setPiece(archive, plan, round, piece) {
  const simulation = simulate(archive, plan);
  if (!simulation || !Number.isInteger(round) ||
      !simulation.days[round]?.pool.includes(piece)) return null;
  const pieces = plan.pieces.slice();
  pieces[round] = piece;
  return { ...plan, pieces };
}

function merit(a, b) {
  return a.rank - b.rank || b.lead - a.lead || b.total - a.total || a.fallbacks - b.fallbacks;
}

// Search a single edit, never a sequence of coordinated changes. In
// particular, moving an earlier bid can make a later choice infeasible.
export function* candidates(archive, plan, round) {
  const current = simulate(archive, plan);
  if (!current || !Number.isInteger(round) || !current.days[round]) return null;
  const trials = [];
  function examine(next, field, value) {
    const result = simulate(archive, next);
    const { total, rank, lead } = result;
    const fallbacks = result.days.reduce((n, day) => n + day.picks.filter(p => p.substituted).length, 0);
    trials.push({ next, field, value, rank, total, lead, fallbacks });
  }
  for (const field of ['tickets', 'cells']) {
    for (let i = 0; i < 9; i++) {
      if (i === round) continue;
      examine(exchange(plan, field, round, i), field, i);
      yield trials.length;
    }
  }
  const available = current.days[round].picks[plan.seat].options;
  for (const piece of new Set(available)) {
    if (piece === plan.pieces[round]) continue;
    const pieces = plan.pieces.slice();
    pieces[round] = piece;
    examine({ ...plan, pieces }, 'pieces', piece);
    yield trials.length;
  }
  return trials.sort(merit);
}

export function notebook(archive, seat) {
  const original = copyPlan(archive, seat);
  if (!original) return null;
  const history = [original];
  const pages = [null, null];
  let cursor = 0, round = 0;
  function push(plan, focus = round) {
    if (!validPlan(archive, plan) || plan.seat !== seat ||
        !Number.isInteger(focus) || focus < 0 || focus > 8) return false;
    const previous = history[cursor];
    if (!changed(plan, previous).length && plan.policy === previous.policy) return false;
    history.splice(cursor + 1);
    history.push(plan);
    if (history.length > 100) history.shift();
    cursor = history.length - 1;
    round = focus;
    return true;
  }
  function seek(i) {
    if (!Number.isInteger(i) || i < 0 || i >= history.length) return false;
    cursor = i;
    return true;
  }
  function save(slot) {
    if (slot !== 0 && slot !== 1) return false;
    pages[slot] = { plan: history[cursor], round };
    return true;
  }
  function recall(slot) {
    if ((slot !== 0 && slot !== 1) || !pages[slot]) return false;
    const entry = pages[slot];
    push(entry.plan, entry.round);
    round = entry.round;
    return true;
  }
  return {
    push, save, recall, undo: () => seek(cursor - 1), redo: () => seek(cursor + 1),
    reset: () => push(original, 0),
    select(i) {
      if (!Number.isInteger(i) || i < 0 || i >= 9) return false;
      round = i;
      return true;
    },
    get round() { return round; },
    get plan() { return history[cursor]; },
    get pages() { return pages.slice(); },
    get canUndo() { return cursor > 0; },
    get canRedo() { return cursor < history.length - 1; },
  };
}

// Compact, local-only practice description. It includes the original
// replay; results and scores are always recomputed from the choices.
export function pack(archive, plan, round) {
  if (!validPlan(archive, plan) || !Number.isInteger(round) || round < 0 || round > 8) return null;
  return ['KVR1', archive.code, String(plan.seat) + policies.indexOf(plan.policy) + round,
    plan.tickets.join(''), plan.cells.join(''), plan.pieces.join('')].join('/');
}

export function unpack(archive, code) {
  if (typeof code !== 'string' || code.length > 180) return null;
  const parts = code.split('/');
  if (parts.length !== 6 || parts[0] !== 'KVR1' || parts[1] !== archive.code ||
      !/^[0-3][0-2][0-8]$/.test(parts[2]) || !parts.slice(3).every(s => /^\d{9}$/.test(s))) return null;
  const [seat, policy, round] = Array.from(parts[2], Number);
  const [tickets, cells, pieces] = parts.slice(3).map(s => Array.from(s, Number));
  const plan = { seat, policy: policies[policy], tickets, cells, pieces };
  return pack(archive, plan, round) === code ? { plan, round } : null;
}

// Find the best ticket exchange that claims each currently unavailable
// piece. Swapping with an earlier round can also change the carried lot.
export function* claims(archive, plan, round) {
  const current = simulate(archive, plan);
  if (!current || !Number.isInteger(round) || !current.days[round]) return null;
  const day = current.days[round];
  const taken = [...new Set(day.pool)].filter(piece => !day.picks[plan.seat].options.includes(piece));
  const results = [];
  for (const piece of taken) {
    const options = [];
    for (let i = 0; i < 9; i++) {
      if (i === round) continue;
      const next = exchange(plan, 'tickets', round, i);
      next.pieces = next.pieces.slice();
      next.pieces[round] = piece;
      const result = simulate(archive, next);
      const pick = result.days[round].picks[plan.seat];
      if (pick.piece === piece) {
        const fallbacks = result.days.reduce((n, row) => n + row.picks.filter(p => p.substituted).length, 0);
        options.push({ next, piece, swap: i, total: result.total, lead: result.lead, rank: result.rank, fallbacks });
      }
      yield i;
    }
    results.push({ piece, options: options.sort(merit) });
  }
  return results;
}
