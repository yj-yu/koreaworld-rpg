import { capacity, rounds } from './catalogue.js';
import { paired, featured } from './exhibit.js';
import { offering, priority, settle, valid } from './sale.js';

function estimate(state, seat, lot, role) {
  const { rules, lots } = state.book;
  const owned = state.accounts[seat].stock.map(id => lots[id]);
  const theme = featured(rules, lot);
  const pairs = owned.filter(item => paired(item, lot)).length;
  const same = owned.filter(item => item.piece === lot.piece).length;
  let interest = lot.value + (theme ? 4 : 0);
  if (role === 'collector') interest += theme ? 3 : -1;
  if (role === 'saver') interest += 5 - lot.reserve;
  if (role === 'match') interest += Math.min(2, pairs) * 2;
  if (role === 'anchor') interest += same ? 5 : Number(theme);
  if (owned.length >= capacity) {
    const weakest = Math.min(...owned.map(item => item.value + (featured(rules, item) ? 4 : 0)));
    interest -= weakest;
  }
  return interest;
}

// Opponents use only public information at the start of a round. They
// cannot observe a human bid or a rival's not-yet-opened envelope.
export function plan(state, seat, role) {
  const account = state.accounts[seat];
  const remaining = rounds - state.round;
  const needed = Math.max(1, capacity - account.stock.length);
  const pace = Math.ceil(account.balance / Math.min(needed, remaining));
  const last = remaining === 1;
  const lots = offering(state);
  const choices = lots.map((lot, column) => ({
    lot, column, interest: estimate(state, seat, lot, role),
    tie: Number(priority(state, column) === seat),
  })).sort((a, b) => b.interest - a.interest || b.tie - a.tie || a.lot.id - b.lot.id);
  const bids = [0, 0, 0];
  let left = account.balance;
  for (const { lot, column, interest, tie } of choices) {
    if (left < lot.reserve || (!last && interest < 4)) continue;
    const future = state.book.lots.slice((state.round + 1) * 3);
    if (!last && role === 'saver' && interest < 8 && future.some(item => item.value > lot.value)) continue;
    const contest = state.book.rules.price === 'second' ? 1 : 0;
    const wish = lot.reserve + Math.floor((interest - 3) / 2) + contest - tie;
    const thrift = role === 'saver' && !last ? 1 : 0;
    const ceiling = Math.min(left, pace + (interest >= 10 ? 2 : 0) - thrift);
    if (ceiling < lot.reserve && !last) continue;
    const bid = last ? Math.min(left, Math.max(lot.reserve, Math.min(pace, wish + 3))) :
      Math.max(lot.reserve, Math.min(ceiling, wish));
    bids[column] = bid;
    left -= bid;
    if (!last && (interest < 9 || left < (needed - 1) * 5 || needed <= 1)) break;
  }
  return bids;
}

export function submit(state, player) {
  if (!valid(state, 0, player)) return null;
  const rivals = state.book.rules.curators.map((role, i) => plan(state, i + 1, role));
  return settle(state, [player, ...rivals]);
}
