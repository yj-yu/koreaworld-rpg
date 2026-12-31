import { baskets, bill, quantities, recipes, requirements } from './recipes.js';

function stockList(stock) {
  return Object.entries(stock).flatMap(([id,n]) => Array(n).fill(id));
}

export function openShift(shift, prices) {
  const meals = shift.orders.flatMap(order => order.meals);
  const stock = requirements(meals);
  for (const [id,n] of Object.entries(shift.short || {})) {
    if (!Number.isInteger(n) || !(stock[id] >= n && n > 0)) throw Error('Invalid shortage');
    stock[id] -= n;
  }
  return {
    shift, prices,
    menu: [...new Set(meals)],
    market: baskets(shift),
    end: Math.max(...shift.orders.map(o => o.due)),
    time: 0,
    stock,
    spent: bill(stockList(stock)),
    income: 0,
    cash: shift.cash || 0,
    pending: shift.orders.map((order,index) => ({ ...order, index }))
      .sort((a,b) => a.due - b.due || a.index - b.index),
    cooking: [],
    ready: [],
    expired: [],
    served: [],
    missed: [],
    journal: [],
    closed: false
  };
}

export function missing(state,id,count) {
  return recipes[id].uses.filter(key => state.stock[key] < count);
}

export function busyUntil(state,station) {
  return state.cooking.find(job => recipes[job.id].station === station)?.finish || 0;
}

export function marketOpen(state) {
  return !state.closed && !(state.shift.noMarket || []).includes(state.time);
}

export function restriction(state,command) {
  if (state.closed || !command) return 'closed';
  if (command.type === 'wait') return;
  if (command.type === 'buy') {
    if (!Number.isInteger(command.index) || !state.market[command.index]) return 'unknown';
    if (!marketOpen(state)) return 'market';
    if (state.market[command.index].cost > state.cash) return 'cash';
    return;
  }
  const { id, count } = command;
  if (command.type !== 'cook' || !state.menu.includes(id)) return 'unknown';
  const recipe = recipes[id];
  if (!Number.isInteger(count) || count < 1 || count > recipe.capacity) return 'unknown';
  if (busyUntil(state,recipe.station)) return 'busy';
  if (state.time + recipe.time > state.end) return 'late';
  if (missing(state,id,count).length) return 'short';
}

function covers(ready,meals) {
  const have = quantities(ready.map(item => item.id));
  return meals.every(id => --have[id] >= 0);
}

// Reservations are public from the first bell. A later table can still eat
// first if an earlier table needs another dish. A party always eats together.
function serve(state,events) {
  const waiting = [];
  for (const order of state.pending) {
    if (order.arrive <= state.time && covers(state.ready,order.meals)) {
      for (const id of order.meals) {
        state.ready.splice(state.ready.findIndex(item => item.id === id),1);
      }
      const total = order.meals.reduce((n,id) => n + state.prices.selling[id],0);
      state.income += total;
      state.served.push({ order, at: state.time, total });
      events.push({ type: 'served', index: order.index });
    } else if (state.time >= order.due) {
      state.missed.push(order);
      events.push({ type: 'missed', index: order.index });
    } else waiting.push(order);
  }
  state.pending = waiting;
}

function bell(state,events) {
  state.time++;
  const working = [];
  for (const job of state.cooking) {
    if (job.finish > state.time) {
      working.push(job);
      continue;
    }
    events.push({ type: 'ready', id: job.id, count: job.count });
    for (let i=0; i<job.count; i++) {
      state.ready.push({ id: job.id, last: state.time + recipes[job.id].hold });
    }
  }
  state.cooking = working;
  serve(state,events);
  // The last acceptable bell is inclusive. Noodles have to go out immediately.
  const good = [];
  for (const dish of state.ready) {
    if (dish.last <= state.time) {
      state.expired.push(dish);
      events.push({ type: 'expired', id: dish.id });
    } else good.push(dish);
  }
  state.ready = good;
  state.closed = !state.pending.length;
}

// Copy only changing records. Previous turns remain available for undo.
export function step(state,command) {
  if (restriction(state,command)) return state;
  const next = {
    ...state,
    stock: { ...state.stock },
    cooking: [...state.cooking],
    ready: [...state.ready],
    served: [...state.served],
    expired: [...state.expired],
    missed: [...state.missed]
  };
  const events = [];
  if (command.type === 'cook') {
    const { id, count } = command;
    const recipe = recipes[id];
    for (const key of recipe.uses) next.stock[key] -= count;
    next.cooking.push({ id, count, finish: state.time + recipe.time });
  }
  if (command.type === 'buy') {
    const { items, cost } = state.market[command.index];
    for (const key of items) next.stock[key]++;
    next.cash -= cost;
    next.spent += cost;
  }
  bell(next,events);
  next.journal = [...state.journal,{ command: { ...command }, events }];
  return next;
}

export function report(state) {
  const waste = state.expired.length + state.ready.length +
    state.cooking.reduce((sum,job) => sum + job.count,0);
  const unused = stockList(state.stock).length;
  const margin = state.income - state.spent;
  const complete = state.closed && !state.missed.length;
  const clean = complete && !waste && !unused;
  const perfect = clean && state.cash >= (state.shift.reserve || 0);
  return { waste, unused, margin, complete, clean, perfect };
}
