import { rounds, seats } from './catalogue.js';

export function opening(book) {
  return {
    book, round: 0, history: [],
    accounts: Array.from({ length: seats }, () => ({ balance: book.rules.budget, stock: [] })),
  };
}

export function offering(state) {
  return state.book.lots.slice(state.round * 3, state.round * 3 + 3);
}

export function priority(state, column) {
  return (state.book.seed + state.book.hall + state.round + column) % seats;
}

export function valid(state, seat, bids) {
  if (state.round >= rounds || !Number.isInteger(seat) || !state.accounts[seat] ||
      !Array.isArray(bids) || bids.length !== 3) return false;
  const lots = offering(state);
  let sum = 0;
  for (let i = 0; i < bids.length; i++) {
    const amount = bids[i];
    if (!Number.isInteger(amount) || (amount !== 0 && amount < lots[i].reserve)) return false;
    sum += amount;
  }
  // Reserve the entire envelope, even in a second-price auction. The
  // player may win all three items at a tie with the second-highest bid.
  return sum <= state.accounts[seat].balance;
}

export function result(state, envelopes, column) {
  const lot = offering(state)[column];
  const first = priority(state, column);
  const order = Array.from({ length: seats }, (_, i) => (first + i) % seats)
    .filter(i => envelopes[i][column] > 0)
    .sort((a, b) => envelopes[b][column] - envelopes[a][column]);
  const winner = order[0] ?? null;
  const top = winner === null ? 0 : envelopes[winner][column];
  const second = order.length < 2 ? 0 : envelopes[order[1]][column];
  const price = top === 0 ? 0 : state.book.rules.price === 'first' ? top : Math.max(lot.reserve, second);
  return { id: lot.id, reserve: lot.reserve, winner, top, second, first, price, tied: top > 0 && top === second };
}

export function settle(state, envelopes) {
  if (!Array.isArray(envelopes) || envelopes.length !== seats ||
      !state.accounts.every((_, i) => valid(state, i, envelopes[i]))) return null;
  const bids = envelopes.map(row => row.slice());
  const accounts = state.accounts.map(account => ({
    stock: account.stock.slice(), balance: account.balance,
  }));
  const lots = bids[0].map((_, column) => result(state, bids, column));
  for (const lot of lots) {
    if (lot.winner === null) continue;
    const account = accounts[lot.winner];
    account.balance -= lot.price;
    account.stock.push(lot.id);
  }
  const balances = accounts.map(account => account.balance);
  return {
    book: state.book, round: state.round + 1, accounts,
    history: [...state.history, { bids, lots, balances }],
  };
}

// Find the true minimum winning bid with the recorded rival envelopes,
// including the rotating tie break. This is only for settled lots.
export function threshold(frame, column, seat = 0) {
  const lot = frame.lots[column];
  const rivals = frame.bids.map((row, i) => i === seat ? 0 : row[column]);
  const other = Math.max(...rivals);
  const offset = player => (player + seats - lot.first) % seats;
  const beatsTie = rivals.every((amount, i) => amount < other || offset(i) >= offset(seat));
  return other === 0 ? lot.reserve : other + Number(!beatsTie);
}
