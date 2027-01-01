import { capacity, rounds } from './catalogue.js';
import { offering, opening, threshold, valid } from './sale.js';
import { plan, submit } from './curators.js';
import { decode, encode, judge, ready } from './session.js';
import { arrange } from './exhibit.js';

export const strategies = ['keep', 'pass', 'match', 'collector', 'saver', 'anchor'];
const copy = entries => entries.map(row => row.slice());
export const same = (a, b) => a.length === b.length && a.every((value, i) => value === b[i]);

export function source(code) {
  const record = decode(code);
  if (!record?.result) return null;
  const { state, result } = record;
  return { code, book: state.book, state, result, bids: state.history.map(row => row.bids[0].slice()) };
}

// A valid bid before an edit can become unaffordable several rounds later.
// Keep the offending envelope visible and never silently reduce it.
export function run(original, bids) {
  if (!original || !Array.isArray(bids) || bids.length !== rounds) return null;
  let state = opening(original.book);
  const before = [];
  for (let index = 0; index < rounds; index++) {
    const row = bids[index];
    if (!Array.isArray(row) || row.length !== 3 || !Array.from(row).every((amount, col) =>
      Number.isInteger(amount) && amount <= original.book.rules.budget &&
      (amount === 0 || amount >= original.book.lots[index * 3 + col].reserve))) return null;
  }
  for (const row of bids) {
    before.push(state);
    const next = submit(state, row);
    if (!next) {
      const cost = row.reduce((sum, value) => sum + value, 0);
      return { bids: copy(bids), before, state, paused: true, short: cost - state.accounts[0].balance };
    }
    state = next;
  }
  return { bids: copy(bids), before, state, paused: false, short: 0 };
}

export function intervals(state) {
  if (state.round >= rounds) return [];
  const frame = submit(state, [0, 0, 0]).history.at(-1);
  return offering(state).map((lot, column) => {
    const amount = threshold(frame, column);
    const rival = frame.lots[column];
    const price = state.book.rules.price === 'first' ? amount : Math.max(rival.top, lot.reserve);
    return {
      lot, amount, price, affordable: amount <= state.accounts[0].balance,
      opponent: rival.winner, rivalBid: rival.top,
    };
  });
}

export function edit(original, runData, index, row, tail = 'keep') {
  if (!Number.isInteger(index) || index < 0 || index >= rounds || !strategies.includes(tail)) return null;
  const from = runData.before[index];
  if (!from || !valid(from, 0, row)) return null;
  const bids = copy(runData.bids);
  bids[index] = row.slice();
  if (tail !== 'keep') {
    let state = submit(from, row);
    while (state.round < rounds) {
      const next = tail === 'pass' ? [0, 0, 0] : plan(state, 0, tail);
      bids[state.round] = next;
      state = submit(state, next);
    }
  }
  return run(original, bids);
}

// Preserve the relative order of retained exhibits and fill empty places
// from the new acquisitions. This measures the effect before rearranging.
export function retain(original, stock) {
  const kept = original.result.player.ids.filter(id => stock.includes(id));
  return kept.concat(stock.filter(id => !kept.includes(id))).slice(0, capacity);
}

export function* rate(original, branch, cache = new Map(), ids = null) {
  if (!branch || branch.paused) return null;
  const { state } = branch;
  if (ids && !ready(state.accounts[0].stock, ids)) return null;
  const layouts = [];
  for (const { stock } of state.accounts) {
    const key = [state.book.hall, state.book.seed, ...stock].join(':');
    if (!cache.has(key)) {
      const layout = yield* arrange(state.book, stock);
      cache.set(key, layout.ids);
    }
    layouts.push(cache.get(key).slice());
  }
  const auto = judge(state, layouts);
  layouts[0] = ids ?? retain(original, state.accounts[0].stock);
  const manual = judge(state, layouts);
  const player = auto.find(row => row.seat === 0);
  const margin = player.total - Math.max(...auto.filter(row => row.seat).map(row => row.total));
  return {
    auto, manual, player, margin, preserved: manual.find(row => row.seat === 0),
    code: encode(state, player.ids),
  };
}

export function differences(original, branch) {
  const turns = branch.state.history.map((frame, round) => {
    const base = original.state.history[round];
    const lots = frame.lots.map((item, i) => ({
      id: item.id, was: base.lots[i], now: item,
      owner: item.winner !== base.lots[i].winner,
      paid: item.price !== base.lots[i].price,
    }));
    const changed = frame.bids.map((row, i) => !same(row, base.bids[i]));
    const money = frame.balances.map((value, i) => value - base.balances[i]);
    return { round, frame, base, lots, money, changed };
  });
  const all = turns.flatMap(row => row.lots);
  return {
    turns,
    edited: turns.filter(row => row.changed[0]).length,
    reactions: turns.filter(row => row.changed.slice(1).some(Boolean)).length,
    changes: all.filter(lot => lot.owner).length,
    cheaper: all.filter(lot => !lot.owner && lot.now.winner === 0 && lot.now.price < lot.was.price),
    lost: all.filter(lot => lot.owner && lot.was.winner === 0),
    gained: all.filter(lot => lot.owner && lot.now.winner === 0),
  };
}

export function variations(original) {
  const initial = run(original, original.bids);
  const history = [initial], saved = [null, null];
  let cursor = 0, round = 0;
  function select(i) {
    if (!Number.isInteger(i) || i < 0 || i >= history[cursor].before.length) return false;
    round = i;
    return true;
  }
  function push(next, focus) {
    if (!next) return false;
    if (!history[cursor].bids.every((row, i) => same(row, next.bids[i]))) {
      history.splice(cursor + 1);
      history.push(next);
      if (history.length > 64) history.shift();
      cursor = history.length - 1;
    }
    round = focus ?? (next.paused ? next.state.round : round);
    return true;
  }
  function move(i) {
    if (!history[i]) return false;
    cursor = i;
    round = Math.min(round, history[cursor].before.length - 1);
    return true;
  }
  return {
    get current() { return history[cursor]; },
    get round() { return round; },
    get canUndo() { return cursor > 0; },
    get canRedo() { return cursor + 1 < history.length; },
    get pages() { return saved.slice(); },
    select,
    update(row, tail) { return push(edit(original, history[cursor], round, row, tail)); },
    reset() { return push(initial, 0); },
    undo() { return move(cursor - 1); },
    redo() { return move(cursor + 1); },
    save(i) {
      if (![0, 1].includes(i)) return false;
      saved[i] = { bids: copy(history[cursor].bids), round };
      return true;
    },
    load(i) {
      if (![0, 1].includes(i) || !saved[i]) return false;
      return push(run(original, saved[i].bids), saved[i].round);
    },
    restore(code) {
      const incoming = readPlan(original, code);
      return !!incoming && push(incoming.branch, incoming.round);
    },
  };
}

export function writePlan(original, branch, round) {
  if (!Number.isInteger(round) || !branch.before[round]) return null;
  const rows = branch.bids.map(row => row.join('.')).join('-');
  return ['KAR1', original.code, round, rows].join('|');
}

export function readPlan(original, code) {
  if (typeof code !== 'string' || code.length > 200) return null;
  const fields = code.split('|');
  if (fields.length !== 4 || fields[0] !== 'KAR1' || fields[1] !== original.code) return null;
  const bids = fields[3].split('-').map(row => row.split('.').map(Number));
  const branch = run(original, bids);
  const round = Number(fields[2]);
  if (!branch || writePlan(original, branch, round) !== code) return null;
  return { branch, round };
}
