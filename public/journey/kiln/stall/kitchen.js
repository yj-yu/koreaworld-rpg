// One turn is one action. Each steamer holds a single order until delivery.
// The kitchen clock advances only on a valid action, never in real time.
export const wait = 15;
export const action = code => code === wait ? 'wait' : ['steam', 'dress', 'serve'][code % 3];
export const customer = code => Math.floor(code / 3);

function initial(orders) {
  return { turn: 1, ready: orders.map(() => 0), dressed: 0, served: orders.map(() => 0) };
}

export function options(orders, capacity, state) {
  const { turn, ready, dressed, served } = state;
  const free = ready.filter((time, i) => time && !served[i]).length < capacity;
  const choices = [];
  let pending = false;
  for (const [i, ticket] of orders.entries()) {
    if (served[i]) continue;
    if (turn < ticket.opens) {
      pending = true;
      continue;
    }
    if (!ready[i] && free) choices.push(3 * i);
    if (!(dressed & (1 << i))) choices.push(3 * i + 1);
    else if (ready[i] && ready[i] <= turn) choices.push(3 * i + 2);
    if (ready[i] > turn) pending = true;
  }
  if (pending) choices.push(wait);
  return choices;
}

function advance(orders, state, code) {
  const next = { ...state, turn: state.turn + 1 };
  const i = customer(code);
  switch (action(code)) {
    case 'steam':
      next.ready = state.ready.slice();
      next.ready[i] = state.turn + orders[i].heat;
      break;
    case 'dress':
      next.dressed |= 1 << i;
      break;
    case 'serve':
      next.served = state.served.slice();
      next.served[i] = state.turn;
      break;
  }
  return next;
}

export function inspect(orders, capacity, moves) {
  if (!Array.isArray(moves) || moves.length > 64) return null;
  let state = initial(orders);
  for (const code of moves) {
    if (!options(orders, capacity, state).includes(code)) return null;
    state = advance(orders, state, code);
  }
  const late = state.served.map((time, i) => Math.max(0, time - orders[i].due));
  const delivered = state.served.filter(Boolean).length;
  return {
    state, late, delivered, done: delivered === orders.length,
    misses: late.filter(Boolean).length, delay: late.reduce((a, b) => a + b, 0),
    choices: options(orders, capacity, state),
  };
}

export function better(a, b) {
  if (!b || a.misses !== b.misses) return !b || a.misses < b.misses;
  if (a.delay !== b.delay) return a.delay < b.delay;
  return a.state.turn < b.state.turn;
}

// Cache the remaining cost only. Past deliveries have already been scored,
// so their exact times and the start of a fully cooked cake are irrelevant.
export function chef(orders, capacity) {
  const cache = new Map();
  function solve(state) {
    const { turn, ready, served, dressed } = state;
    const key = [turn, dressed, ...ready.map((at, i) => served[i] ? -1 : at && Math.max(turn, at))].join('/');
    if (cache.has(key)) return cache.get(key);
    const choices = options(orders, capacity, state);
    if (!choices.length) return { misses: 0, delay: 0, state, hint: null };
    let best;
    // Idle turns can only help if there is no useful action. Serving
    // immediately or preparing a garnish cannot occupy an extra steamer.
    const skipWait = choices.some(code => code !== wait && action(code) !== 'steam');
    for (const code of choices) {
      if (code === wait && skipWait) continue;
      const next = advance(orders, state, code);
      const penalty = action(code) === 'serve' ? Math.max(0, turn - orders[customer(code)].due) : 0;
      const tail = solve(next);
      const candidate = {
        misses: tail.misses + Number(penalty > 0), delay: tail.delay + penalty,
        state: tail.state, hint: code,
      };
      if (better(candidate, best)) best = candidate;
    }
    cache.set(key, best);
    return best;
  }
  return state => {
    const answer = solve(state);
    return { hint: answer.hint, turn: answer.state.turn - 1, misses: answer.misses, delay: answer.delay };
  };
}
