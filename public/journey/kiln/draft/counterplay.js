import { apply, begin, rankings, rounds } from './match.js';
import { decode, encode, review } from './record.js';
import { form, hue, points } from './rules.js';

export const policies = ['shape', 'color', 'left'];
const slot = value => Number.isInteger(value) && value >= 0 && value < rounds;
const seatOf = (archive, seat) => slot(seat) && seat < archive.config.players.length;

// Reconstruct each seat's intentions by round, independent of its position
// in the pick order. Only a completed record can be used as the source.
export function archiveOf(code) {
  const data = decode(code);
  if (!data) return null;
  const { config, moves } = data;
  const history = review(config, moves);
  const seats = config.players.map(() => []);
  for (let i = 0; i < moves.length; i++) {
    const state = history.frames[i];
    if (state.phase !== 'place') continue;
    const { actor, round, bids, order, lots } = state;
    const { lot, cell } = moves[i];
    seats[actor][round] = {
      token: bids[actor], lot, cell, piece: lots[lot], position: order.indexOf(actor),
    };
  }
  return { code, config, seats, table: history.state };
}

export function copyPlan(archive, seat) {
  if (!seatOf(archive, seat)) return null;
  const source = archive.seats[seat];
  return {
    seat, policy: 'shape',
    tickets: source.map(entry => entry.token),
    cells: source.map(entry => entry.cell),
    pieces: source.map(entry => entry.piece),
  };
}

function complete(list, accepts) {
  return Array.isArray(list) && list.length === rounds && Array.from(list).every(accepts);
}

export function validPlan(archive, plan) {
  return !!plan && seatOf(archive, plan.seat) && policies.includes(plan.policy) &&
    complete(plan.tickets, n => Number.isInteger(n) && n > 0 && n <= rounds) &&
    complete(plan.cells, slot) && complete(plan.pieces, slot) &&
    new Set(plan.tickets).size === rounds && new Set(plan.cells).size === rounds;
}

// Tickets and shelf cells are used exactly once. An edit exchanges two
// rounds, so the rest of the season always remains playable.
export function exchange(plan, field, a, b) {
  if (!['tickets', 'cells'].includes(field) || !slot(a) || !slot(b) || a === b) return null;
  const next = plan[field].slice();
  [next[a], next[b]] = [next[b], next[a]];
  return { ...plan, [field]: next };
}

export function choose(lots, wish, previous, policy) {
  if (lots[previous] === wish) return previous;
  const exact = lots.indexOf(wish);
  if (exact >= 0) return exact;
  if (policy === 'left') return 0;
  const priority = policy === 'shape' ? [form, hue] : [hue, form];
  for (const kind of priority) {
    const similar = lots.findIndex(piece => kind(piece) === kind(wish));
    if (similar >= 0) return similar;
  }
  return 0;
}

// All seats keep their original bids and cells except for the edited
// studio. If a piece becomes unavailable, use the declared fallback.
// The remaining piece is carried by the real match engine.
export function simulate(archive, plan) {
  if (!validPlan(archive, plan)) return null;
  const { config, seats } = archive;
  let state = begin(config);
  const moves = [], days = [];
  const totals = seats.map(() => 0);
  while (state.phase !== 'done') {
    const { actor, round } = state;
    const own = actor === plan.seat;
    const original = seats[actor][round];
    if (state.phase === 'bid') {
      const token = own ? plan.tickets[round] : original.token;
      const move = { type: 'bid', token };
      moves.push(move);
      state = apply(state, move);
      continue;
    }
    if (!state.taken) days.push({
      bids: state.bids, order: state.order, pool: state.lots, picks: [], before: state.boards,
    });
    const day = days[round];
    const wish = own ? plan.pieces[round] : original.piece;
    const cell = own ? plan.cells[round] : original.cell;
    const lot = choose(state.lots, wish, original.lot, plan.policy);
    const piece = state.lots[lot];
    const move = { type: 'place', cell, lot };
    const next = apply(state, move);
    const score = points(next.boards[actor], state.exhibit);
    day.picks[actor] = {
      actor, wish, piece, cell, lot, options: state.lots, position: state.taken,
      substituted: piece !== wish, changed: piece !== original.piece,
      delta: score.total - totals[actor], score,
    };
    totals[actor] = score.total;
    if (state.lots.length === 2) {
      day.carry = state.lots[1 - lot];
      day.boards = next.boards;
      day.totals = totals.slice();
    }
    moves.push(move);
    state = next;
  }
  const results = rankings(state);
  const rank = results.find(row => row.id === plan.seat).rank;
  const total = totals[plan.seat];
  const lead = total - Math.max(...totals.filter((_, i) => i !== plan.seat));
  return { days, moves, results, totals, total, rank, lead, boards: state.boards };
}

export function asMatch(archive, simulation) {
  return encode(archive.config, simulation.moves);
}
