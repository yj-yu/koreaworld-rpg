import { rounds, seats } from './catalogue.js';
import { threshold } from './sale.js';

export function accountReport(state, seat) {
  if (!Number.isInteger(seat) || !state.accounts[seat]) return null;
  const entries = [];
  let balance = state.book.rules.budget;
  for (const [round, frame] of state.history.entries()) {
    const before = balance;
    const lots = frame.lots.map((lot, column) => {
      const bid = frame.bids[seat][column];
      const won = lot.winner === seat;
      const required = threshold(frame, column, seat);
      const paid = won ? lot.price : 0;
      balance -= paid;
      const reserved = frame.bids[seat].reduce((sum, value) => sum + value, 0) - bid;
      return {
        id: lot.id, bid, won, paid, required,
        canWin: reserved + required <= before,
        saving: won ? Math.max(0, paid - required) : 0,
        loss: won || !bid ? 0 : required - bid,
        tieLost: !won && bid > 0 && lot.top === bid,
      };
    });
    entries.push({ round, before, balance, lots, spent: before - balance });
  }
  const lots = entries.flatMap(row => row.lots);
  return {
    seat, entries, balance,
    offers: lots.filter(lot => lot.bid > 0).length,
    bought: lots.filter(lot => lot.won).length,
    missedTies: lots.filter(lot => lot.tieLost).length,
    savings: lots.reduce((n, lot) => n + lot.saving, 0),
    spent: state.book.rules.budget - balance,
  };
}

export function rivalry(state, left, right) {
  if (left === right || ![left, right].every(i => Number.isInteger(i) && i >= 0 && i < seats)) return null;
  const together = [];
  for (const frame of state.history) {
    for (const [column, lot] of frame.lots.entries()) {
      const a = frame.bids[left][column], b = frame.bids[right][column];
      if (!a || !b) continue;
      together.push({
        id: lot.id, a, b, winner: lot.winner, price: lot.price,
        gap: Math.abs(a - b), tied: a === b,
      });
    }
  }
  return {
    together,
    wins: [left, right].map(seat => together.filter(row => row.winner === seat).length),
    outside: together.filter(row => ![left, right].includes(row.winner)).length,
  };
}

export function awards(game) {
  if (game.state.round !== rounds || !game.results) return null;
  const cards = game.results.map(row => {
    const report = accountReport(game.state, row.seat);
    const shown = new Set(row.ids);
    const stored = game.state.accounts[row.seat].stock.filter(id => !shown.has(id));
    const cost = report.entries.flatMap(entry => entry.lots)
      .reduce((sum, lot) => sum + (shown.has(lot.id) ? lot.paid : 0), 0);
    return {
      person: row.person, seat: row.seat, stored, cost,
      used: shown.size, spent: report.spent,
      coordination: row.score.links + row.score.middle + row.score.frame,
      theme: row.score.theme,
      value: row.score.base,
      score: row.total,
    };
  });
  const leaders = key => {
    const top = Math.max(...cards.map(row => row[key]));
    return top ? cards.filter(row => row[key] === top).map(row => row.person) : [];
  };
  return { cards, theme: leaders('theme'), coordination: leaders('coordination'), value: leaders('value') };
}
