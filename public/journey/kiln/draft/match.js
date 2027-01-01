import { exhibits, points, preview } from './rules.js';

export const seats = ['local', 'collector', 'weaver', 'rival'];
export const rounds = 9;
export const tickets = Array.from({ length: rounds }, (_, i) => i + 1);

// One balanced set per seat plus a single extra lot. The last unclaimed
// piece stays on the auction table for the following round.
function shuffle(count, seed) {
  const deck = Array.from({ length: count * rounds + 1 }, (_, i) => (i + seed) % rounds);
  let state = seed + 1;
  for (let i = deck.length - 1; i > 0; i--) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    const j = Math.floor((state / 4294967296) * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function begin(config) {
  if (!config || typeof config !== 'object') return null;
  const { players, seed, theme } = config;
  if (!Array.isArray(players) || players.length < 2 || players.length > 4 ||
      !Array.from(players).every(role => seats.includes(role)) ||
      !Number.isInteger(seed) || seed < 0 || seed > 9999 ||
      !Number.isInteger(theme) || !exhibits[theme]) return null;
  const count = players.length;
  const deck = shuffle(count, seed);
  return {
    config: { players: players.slice(), seed, theme }, exhibit: exhibits[theme],
    count, deck, round: 0, phase: 'bid', actor: 0, bids: players.map(() => null),
    boards: players.map(() => Array(rounds).fill(null)),
    hands: players.map(() => tickets.slice()), lots: deck.slice(0, count + 1),
    order: [], taken: 0,
  };
}

function bid(state, token) {
  const { actor, count, round, hands } = state;
  if (!hands[actor].includes(token)) return null;
  const bids = state.bids.slice();
  bids[actor] = token;
  if (bids.includes(null)) return { ...state, bids, actor: (actor + 1) % count };
  const tie = i => (i + count - round % count) % count;
  const order = bids.map((_, i) => i).sort((a, b) => bids[b] - bids[a] || tie(a) - tie(b));
  return {
    ...state, bids, order, actor: order[0], phase: 'place',
    hands: hands.map((hand, i) => hand.filter(n => n !== bids[i])),
  };
}

function place(state, lot, cell) {
  if (!Number.isInteger(lot) || lot < 0 || lot >= state.lots.length) return null;
  const { actor, count, deck } = state;
  const move = preview(state.boards[actor], state.exhibit, cell, state.lots[lot]);
  if (!move) return null;
  const boards = state.boards.slice(), lots = state.lots.slice();
  boards[actor] = move.next;
  lots.splice(lot, 1);
  const taken = state.taken + 1;
  if (taken < count) return { ...state, boards, lots, taken, actor: state.order[taken] };
  const round = state.round + 1;
  if (round === rounds) return { ...state, boards, lots, taken, phase: 'done', actor: null };
  const start = count * round + 1;
  return {
    ...state, boards, round, actor: round % count, phase: 'bid', taken: 0, order: [],
    bids: state.bids.map(() => null), lots: lots.concat(deck.slice(start, start + count)),
  };
}

// No downstream reader, including a computer opponent, needs an earlier
// player's sealed bid. Hands change only when all tickets are revealed.
export function publicTable(state) {
  const { deck, bids, ...visible } = state;
  return state.phase === 'bid' ? visible : { ...visible, bids };
}

export function apply(state, move) {
  if (!move || state.phase === 'done' || state.phase !== move.type) return null;
  return state.phase === 'bid' ? bid(state, move.token) : place(state, move.lot, move.cell);
}

export function rankings(state) {
  const results = state.boards.map((board, id) => ({ id, ...points(board, state.exhibit) }));
  results.sort((a, b) => b.total - a.total || a.id - b.id);
  let rank = 1;
  results.forEach((entry, i) => {
    if (i && entry.total !== results[i - 1].total) rank = i + 1;
    entry.rank = rank;
  });
  return results;
}
