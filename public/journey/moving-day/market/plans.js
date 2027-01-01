import { choices, count, current, needs, offerId, turnsPerRound } from './exchange.js';

// Ignore inputs in this feasibility bound. If even collecting everything
// on offer falls short, no sequence of swaps can fill the bag.
export function possible(state) {
  if (state.phase !== 'open') return state.phase === 'won';
  const { day, stamps, round, slots } = state;
  const remaining = slots + turnsPerRound * (day.rounds.length - round - 1);
  if (stamps.length + remaining < day.stamps) return false;
  const offers = current(state).concat(...day.rounds.slice(round + 1));
  if (state.held?.round === round) offers.push(state.held);
  const seen = new Set(stamps);
  const possibleBag = { ...state.bag };
  for (const offer of offers) {
    seen.add(offer.stall);
    for (const [id, n] of Object.entries(offer.receive)) possibleBag[id] = (possibleBag[id] || 0) + n;
  }
  return seen.size >= day.stamps && !count(needs(possibleBag, day.target));
}

// Trade order and past conversation do not affect the remaining offers.
// Cache only the things a future swap can depend on.
function identity(state) {
  const stock = Object.keys(state.bag).sort().map(id => id + state.bag[id]).join(',');
  return [
    state.round, state.slots, stock, [...state.stamps].sort().join(','),
    [...state.used].sort().join(','), Number(state.ticket), state.held ? offerId(state.held) : ''
  ].join('/');
}

function progress(choice) {
  const { state, kind, fresh } = choice;
  if (state.phase === 'won') return 100;
  if (kind === 'pass') return -3 - 4 * count(needs(state.bag, state.day.target));
  const outstanding = count(needs(state.bag, state.day.target));
  return (fresh ? 4 : 0) - 4 * outstanding - (kind === 'hold' ? 5 : 0);
}

export function plan(state, budget = 5500) {
  const seen = new Set();
  function visit(node) {
    if (node.phase === 'won') return [];
    if (--budget < 0 || !possible(node)) return null;
    const key = identity(node);
    if (seen.has(key)) return null;
    seen.add(key);
    const candidates = choices(node).sort((a, b) => progress(b) - progress(a));
    for (const choice of candidates) {
      const rest = visit(choice.state);
      if (rest) return [choice.key, ...rest];
      if (budget < 0) break;
    }
    return null;
  }
  return visit(state);
}
