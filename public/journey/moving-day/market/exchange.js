export const turnsPerRound = 2;

export function openFair(day) {
  return {
    day, round: 0, slots: turnsPerRound,
    bag: { ...day.start }, used: [], stamps: [], held: null, ticket: true,
    trades: [], skipped: 0, phase: 'open'
  };
}

export function count(stock) {
  return Object.values(stock).reduce((sum, n) => sum + n, 0);
}

export function needs(stock, wanted) {
  const result = {};
  for (const [id, n] of Object.entries(wanted)) {
    const gap = n - (stock[id] || 0);
    if (gap > 0) result[id] = gap;
  }
  return result;
}

export function met(state) {
  return state.stamps.length >= state.day.stamps && !count(needs(state.bag, state.day.target));
}

export function offerId(offer) {
  return offer.round + '.' + offer.index;
}

export function current(state) {
  if (state.phase !== 'open') return [];
  const today = state.day.rounds[state.round].filter(row => !state.used.includes(row.index));
  if (state.held && state.held.round < state.round) today.unshift(state.held);
  return today;
}

export function nextRound(state) {
  const round = state.round + 1;
  if (round === state.day.rounds.length) return { ...state, phase: 'closed', slots: 0, held: null };
  return {
    ...state, round, slots: turnsPerRound, used: [],
    held: state.held?.round === state.round ? state.held : null
  };
}

function spend(state) {
  const next = { ...state, slots: state.slots - 1 };
  if (met(next)) return { ...next, phase: 'won' };
  return next.slots ? next : nextRound(next);
}

// A held offer has its own identity, independent of the new request
// from that stall. Holding costs one turn and the single paper ticket.
function reserve(state, offer) {
  if (!state.ticket) return { error: 'ticket' };
  if (state.round + 1 >= state.day.rounds.length) return { error: 'last' };
  return {
    offer, kind: 'hold',
    state: spend({ ...state, held: offer, ticket: false, used: [...state.used, offer.index] })
  };
}

function trade(state, offer) {
  const missing = needs(state.bag, offer.give);
  if (count(missing)) return { error: 'missing', missing };
  const bag = { ...state.bag };
  for (const [id, n] of Object.entries(offer.give)) {
    bag[id] -= n;
    if (!bag[id]) delete bag[id];
  }
  for (const [id, n] of Object.entries(offer.receive)) bag[id] = (bag[id] || 0) + n;
  const over = count(bag) - state.day.capacity;
  if (over > 0) return { error: 'full', over };
  const fresh = !state.stamps.includes(offer.stall);
  const saved = state.held === offer;
  const next = {
    ...state, bag,
    held: saved ? null : state.held,
    used: saved ? state.used : [...state.used, offer.index],
    stamps: fresh ? [...state.stamps, offer.stall] : state.stamps,
    trades: [...state.trades, { offer, when: state.round }]
  };
  return { state: spend(next), kind: 'trade', offer, fresh, saved };
}

// No journal contains player-supplied lots or a result. Look up every
// listing against the exact round and its then-available reservations.
export function act(state, key) {
  if (state.phase !== 'open') return { error: 'over' };
  if (key === 'pass') {
    return {
      kind: 'pass',
      state: nextRound({ ...state, skipped: state.skipped + state.slots })
    };
  }
  if (typeof key !== 'string' || !/^[th][0-9]\.[0-9]$/.test(key)) return { error: 'invalid' };
  const offer = current(state).find(o => offerId(o) === key.slice(1));
  if (!offer) return { error: 'gone' };
  return key[0] === 't' ? trade(state, offer) : reserve(state, offer);
}

export function choices(state) {
  if (state.phase !== 'open') return [];
  const list = [];
  for (const offer of current(state)) {
    const id = offerId(offer);
    const exchange = trade(state, offer);
    if (exchange.state) list.push({ ...exchange, key: 't' + id });
    const hold = reserve(state, offer);
    if (hold.state) list.push({ ...hold, key: 'h' + id });
  }
  if (state.round + 1 < state.day.rounds.length) list.push({ ...act(state, 'pass'), key: 'pass' });
  return list;
}
