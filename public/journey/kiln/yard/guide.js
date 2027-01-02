import { commands, probe, yard, streets } from './routes.js';
import { check } from '../journal/archive.js';

export const limit = 256;
export function replay(map, path) {
  if (typeof path !== 'string' || path.length > limit || !/^[0-4]*$/.test(path)) return null;
  let state = map.initial;
  const frames = [state];
  for (const code of path) {
    state = probe(map, state, Number(code)).next;
    if (!state) return null;
    frames.push(state);
  }
  return { state, frames, done: state.served === map.stops.length };
}

const key = s => (((s.served * 4 + s.phase) * 4 + s.dir) * 64 + s.cart);
export function directions(map) {
  const cache = new Map();
  function route(start) {
    if (cache.has(key(start))) return cache.get(key(start));
    const queue = [{ state: start, path: '' }];
    const seen = new Set([key(start)]);
    for (let i = 0; i < queue.length; i++) {
      const { state, path } = queue[i];
      if (state.served === map.stops.length) {
        let cursor = start;
        for (let j = 0; j < path.length; j++) {
          cache.set(key(cursor), path.slice(j));
          cursor = probe(map, cursor, Number(path[j])).next;
        }
        cache.set(key(cursor), '');
        return path;
      }
      for (const move of commands.keys()) {
        const next = probe(map, state, move).next;
        if (!next || seen.has(key(next))) continue;
        seen.add(key(next));
        queue.push({ state: next, path: path + move });
      }
    }
    return null;
  }
  return route;
}

export const blank = () => ({ path: '', future: '', best: '' });
export function play(map, record, action) {
  const { path, future } = record;
  if (action === 'back') {
    if (!path) return false;
    record.future = path.at(-1) + future;
    record.path = path.slice(0, -1);
    return true;
  }
  if (action === 'clear') {
    record.path = record.future = '';
    return true;
  }
  const redo = action === 'redo';
  if (redo && !future || !redo && (!Number.isInteger(action) || !commands[action])) return false;
  const next = path + (redo ? future[0] : action);
  const result = replay(map, next);
  if (!result) return false;
  record.path = next;
  record.future = redo ? future.slice(1) : '';
  if (result.done && (!record.best || next.length < record.best.length)) record.best = next;
  return true;
}

export const codec = {
  fresh: book => book.orders.map(() => streets.map(blank)),
  encode: data => data,
  fits: () => true,
  decode(book, data) {
    check(Array.isArray(data) && data.length === book.orders.length);
    return data.map((row, i) => {
      check(Array.isArray(row) && row.length === streets.length);
      return row.map(({ path, future, best }, j) => {
        const map = yard(book.orders[i], j);
        check(typeof path === 'string' && typeof future === 'string' && typeof best === 'string');
        const whole = replay(map, path + future);
        check(whole && (!best || replay(map, best)?.done));
        check(!whole.done || best && best.length <= path.length + future.length);
        return { path, future, best };
      });
    });
  },
};
