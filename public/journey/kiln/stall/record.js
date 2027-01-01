import { markets, tickets } from './menu.js';
import { inspect, better } from './kitchen.js';
import { check } from '../journal/archive.js';

export function shift(book, day) {
  const orders = tickets(book, day);
  const capacity = day ? 2 : 1;
  return { orders, capacity, read: moves => inspect(orders, capacity, moves) };
}

export const records = {
  fresh: () => ({ day: 0, sessions: markets.map(() => ({ moves: [], redo: [], best: [] })) }),
  encode: data => data,
  fits: () => true,
  decode(book, data) {
    check(Number.isInteger(data?.day) && !!markets[data.day]);
    check(Array.isArray(data.sessions) && data.sessions.length === markets.length);
    const sessions = data.sessions.map(({ moves, redo, best }, day) => {
      const { read } = shift(book, day);
      check(Array.isArray(redo) && redo.length <= 64);
      const now = read(moves), record = read(best);
      check(now && record && (!best.length || record.done));
      const future = read(moves.concat(redo.slice().reverse()));
      check(future && (!future.done || record.done && !better(future, record)));
      return { moves, redo, best };
    });
    return { day: data.day, sessions };
  },
};

export function change(session, kitchen, code) {
  const { moves, redo, best } = session;
  if (code === 'undo') {
    if (!moves.length) return false;
    redo.push(moves.pop());
  } else if (code === 'reset') {
    moves.length = redo.length = 0;
  } else {
    const move = code === 'redo' ? redo.at(-1) : code;
    const next = kitchen.read([...moves, move]);
    if (!next) return false;
    if (code === 'redo') redo.pop();
    else redo.length = 0;
    moves.push(move);
    if (next.done && (!best.length || better(next, kitchen.read(best)))) session.best = moves.slice();
  }
  return true;
}
