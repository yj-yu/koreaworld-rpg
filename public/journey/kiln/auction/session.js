import { catalogue, rounds, capacity } from './catalogue.js';
import { evaluate, selection, optimum } from './exhibit.js';
import { opening } from './sale.js';
import { submit } from './curators.js';

export function replay(book, moves) {
  if (!book || !Array.isArray(moves) || moves.length > rounds) return null;
  let state = opening(book);
  for (const bids of moves) {
    state = submit(state, bids);
    if (!state) return null;
  }
  return state;
}

export function finish(state, ids) {
  if (state.round !== rounds || !selection(state.accounts[0].stock, ids) ||
      ids.length !== Math.min(capacity, state.accounts[0].stock.length)) return null;
  const layouts = state.accounts.map(({ stock }, seat) => seat ? optimum(state.book, stock).ids : ids);
  const rows = judge(state, layouts);
  const player = rows.find(row => !row.seat);
  const goal = player.total >= state.book.rules.goal;
  const first = player.rank === 1;
  return { rows, player, goal, first, stars: Number(player.total > 0) + Number(goal) + Number(first && player.total > 0) };
}

export function encode(state, show = null) {
  const bids = state.history.map(frame => frame.bids[0].join('.')).join('-');
  const layout = show === null ? '_' : show.join('.');
  return ['KAC1', state.book.hall, state.book.seed, bids, layout].join('/');
}

export function decode(code) {
  if (typeof code !== 'string' || code.length > 100 || !/^KAC1\/[0-5]\/\d{1,4}\/[.\d-]*\/(?:_|[.\d]*)$/.test(code)) return null;
  const [, hall, seed, choices, display] = code.split('/');
  const book = catalogue(Number(hall), Number(seed));
  const bids = choices ? choices.split('-').map(row => row.split('.').map(Number)) : [];
  const state = replay(book, bids);
  if (!state) return null;
  const ids = display === '_' ? null : display ? display.split('.').map(Number) : [];
  if (encode(state, ids) !== code) return null;
  const result = ids === null ? null : finish(state, ids);
  if (ids !== null && !result) return null;
  return { state, ids, result };
}

export function sale(book, moves = []) {
  let state = replay(book, moves);
  if (!state) return null;
  let result = null;
  function bid(envelope) {
    const next = submit(state, envelope);
    if (!next) return false;
    state = next;
    return true;
  }
  function hang(ids) {
    if (result) return false;
    result = finish(state, ids);
    return !!result;
  }
  return {
    get state() { return state; },
    get result() { return result; },
    get code() { return encode(state, result?.player.ids); },
    bid, hang,
  };
}

export function resume(code) {
  const data = decode(code);
  if (!data) return null;
  const game = sale(data.state.book, data.state.history.map(row => row.bids[0]));
  if (data.ids) game.hang(data.ids);
  return game;
}

// Single-player and shared exhibitions use the same scoring and tie rules.
export function ready(stock, layout) {
  return selection(stock, layout) && layout.length === Math.min(capacity, stock.length);
}

export function judge(state, layouts) {
  if (state.round !== rounds || !Array.isArray(layouts) || layouts.length !== state.accounts.length ||
      !state.accounts.every((account, seat) => ready(account.stock, layouts[seat]))) return null;
  const rows = state.accounts.map(({ balance }, seat) => {
    const chosen = layouts[seat].slice();
    const score = evaluate(state.book, chosen);
    return { seat, balance, ids: chosen, score, total: score.total };
  });
  rows.sort((a, b) => b.total - a.total || b.balance - a.balance);
  rows.forEach((row, i) => {
    const prior = rows[i - 1];
    row.rank = prior && prior.total === row.total && prior.balance === row.balance ? prior.rank : i + 1;
  });
  return rows;
}
