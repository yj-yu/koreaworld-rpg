import { apply, complete, demand, inspect, openOrders, options } from './engine.js';
import { combine, materials, missing, quantity, recipes } from './workshop.js';
import { examples } from './guide.js';

// A donor may be repaired OR stripped. Treat it as capable of both to
// obtain an optimistic bound, never a reason to discard a viable branch.
export function lowerBound(state) {
  const { products } = demand(state);
  let stock = state.stock;
  let count = 0;
  const repairable = {};
  state.shift.donors.forEach((id, i) => {
    if (state.sorted[i]) return;
    count++;
    repairable[id] = (repairable[id] || 0) + 1;
    stock = combine(stock, recipes[id].salvage);
  });
  // Sorting takes one tick; repairs take one extra. For each product
  // without a matching donor, two production ticks are unavoidable.
  let ticks = count + openOrders(state).length;
  let ingredients = {};
  for (const [id, n] of Object.entries(products)) {
    const direct = Math.min(n, repairable[id] || 0);
    ticks += direct + 2 * (n - direct);
    ingredients = combine(ingredients, recipes[id].input, n - direct);
  }
  let required = {};
  for (const [id, n] of Object.entries(ingredients)) {
    if (materials[id]) required = combine(required, { [id]: n });
    else {
      const batches = Math.max(0, n - (stock[id] || 0));
      ticks += batches;
      required = combine(required, recipes[id].input, batches);
    }
  }
  return quantity(missing(stock, required)) ? Infinity : ticks;
}

function fingerprint(state) {
  const bins = Object.keys(state.stock).sort().map(id => id + state.stock[id]);
  const flags = list => list.map(value => value ? 1 : 0).join('');
  return [bins.join(), flags(state.sorted), flags(state.delivered), state.power].join('/');
}

// Reuse the worked schedule when the player has done some of its steps
// out of order. Count repeated recipes separately and validate the rest.
function follow(state, log) {
  const pending = [...examples[state.shift.level]];
  for (const key of log) {
    const at = pending.indexOf(key);
    if (at >= 0) pending.splice(at, 1);
  }
  for (const key of pending) {
    const result = apply(state, key);
    if (!result.state) return null;
    state = result.state;
  }
  return complete(state) ? pending : null;
}

function priorities(state) {
  const first = openOrders(state)[0];
  const priority = new Set(Object.keys(first?.items || {}));
  for (const id of [...priority]) {
    for (const part of Object.keys(recipes[id].input)) priority.add(part);
  }
  const schedule = examples[state.shift.level];
  return job => {
    const rank = schedule.indexOf(job.key);
    const preferred = rank < 0 ? 0 : 40 - rank;
    if (job.kind === 'give') return 200 - job.index;
    if (job.kind === 'share') return -100;
    if (job.kind === 'charge') return state.power < 1 ? 10 : -20;
    return preferred + (priority.has(job.id) && job.kind !== 'take' ? 40 : 0);
  };
}

export function solve(state, log = [], budget = 300) {
  if (complete(state)) return [];
  const plan = follow(state, log);
  if (plan) return plan;
  const seen = new Map();
  function search(current) {
    if (complete(current)) return [];
    if (--budget < 0 || current.time + lowerBound(current) > current.shift.limit) return null;
    const key = fingerprint(current);
    if (seen.get(key) <= current.time) return null;
    seen.set(key, current.time);
    const priority = priorities(current);
    const jobs = options(current).sort((a, b) => priority(b) - priority(a));
    for (const job of jobs) {
      if (budget <= 0) break;
      const next = inspect(current, job).state;
      if (!next) continue;
      const rest = search(next);
      if (rest) return [job.key, ...rest];
    }
    return null;
  }
  return search(state);
}
