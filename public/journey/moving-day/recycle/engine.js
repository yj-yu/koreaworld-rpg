import { combine, materials, missing, quantity, recipes } from './workshop.js';

export const maxPower = 4;

export function openWorkshop(shift) {
  return {
    shift, time: 0, stock: { ...shift.stock }, power: shift.power,
    sorted: shift.donors.map(() => null),
    delivered: shift.orders.map(() => null),
    shared: 0, crafted: 0, charged: 0
  };
}

export function complete(state) {
  return state.sorted.every(Boolean) && state.delivered.every(Boolean);
}

export function openOrders(state) {
  return state.shift.orders.filter((_, i) => !state.delivered[i]);
}

// Calculate the outstanding products from all orders together, then
// expand just their missing components. Shared stock is counted once.
export function demand(state) {
  const needed = openOrders(state).reduce((totals, order) => combine(totals, order.items), {});
  let pending = missing(state.stock, needed);
  for (const [id, n] of Object.entries(pending)) {
    pending = combine(pending, recipes[id].input, n);
  }
  const parts = Object.fromEntries(Object.entries(pending).filter(([id]) => !recipes[id]?.donor));
  const short = missing(state.stock, parts);
  return { products: missing(state.stock, needed), parts: short, total: pending };
}

export function options(state) {
  if (complete(state)) return [];
  const { shift } = state;
  const result = [];
  function add(key, kind, time, power, input, output, detail = {}) {
    result.push({ key, kind, time, power, input, output, ...detail });
  }
  const needs = demand(state);
  shift.orders.forEach((order, index) => {
    if (!state.delivered[index]) add('give' + index, 'give', 1, -2, order.items, {}, { index });
  });
  shift.donors.forEach((id, index) => {
    if (state.sorted[index]) return;
    const job = recipes[id];
    add('take' + index, 'take', 1, 0, {}, job.salvage, { index, id });
    if (needs.products[id]) add('fix' + index, 'fix', 2, 1, job.repair, { [id]: 1 }, { index, id });
  });
  for (const id of shift.book) {
    const job = recipes[id];
    if (needs.products[id] || needs.parts[id]) {
      add('make-' + id, 'make', job.donor ? 2 : 1, job.power, job.input, { [id]: 1 }, { id });
    }
  }
  if (state.power < maxPower) add('charge', 'charge', 2, -2, {}, {});
  for (const id of Object.keys(state.stock)) {
    if (materials[id]) add('share-' + id, 'share', 1, 0, { [id]: 1 }, {}, { id });
  }
  return result;
}

// Input and output are committed together. Crafting can free slots even
// at full capacity. Energy rewards are credited after a legal delivery.
export function inspect(state, job) {
  if (state.time + job.time > state.shift.limit) return { error: 'closed' };
  const shortage = missing(state.stock, job.input);
  if (quantity(shortage)) return { error: 'short', shortage };
  if (state.power < job.power) return { error: 'power' };
  const stock = combine(combine(state.stock, job.input, -1), job.output);
  const over = quantity(stock) - state.shift.capacity;
  if (over > 0) return { error: 'full', over };
  const next = {
    ...state, stock, time: state.time + job.time,
    power: Math.min(maxPower, state.power - job.power)
  };
  if (job.kind === 'take' || job.kind === 'fix') {
    next.sorted = [...state.sorted];
    next.sorted[job.index] = job.kind;
  } else if (job.kind === 'give') {
    next.delivered = [...state.delivered];
    next.delivered[job.index] = next.time;
  } else if (job.kind === 'make') next.crafted++;
  else if (job.kind === 'share') next.shared++;
  else if (job.kind === 'charge') next.charged++;
  return { state: next, job };
}

export function apply(state, key) {
  if (typeof key !== 'string' || key.length > 24) return { error: 'invalid' };
  const job = options(state).find(o => o.key === key);
  return job ? inspect(state, job) : { error: 'invalid' };
}

export function summary(state) {
  const late = state.delivered.filter((at, i) => at && at > state.shift.orders[i].due).length;
  return {
    late,
    repaired: state.sorted.filter(kind => kind === 'fix').length,
    salvaged: state.sorted.filter(kind => kind === 'take').length,
    orders: state.delivered.filter(Boolean).length,
    remaining: state.shift.limit - state.time
  };
}
