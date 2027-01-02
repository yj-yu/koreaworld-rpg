import { check } from '../journal/archive.js';
import { course, courses, travel } from './road.js';

const count = courses.length;

export function truck() {
  return { moves: [], later: [], record: [], best: Infinity };
}

function decodeMoves(text, road) {
  check(typeof text === 'string' && text.length <= road.stops.length && /^[0-3]*$/.test(text));
  return [...text].map(Number);
}

// Verify the entire timeline including the redo tail. A damaged replica is
// a legitimate checkpoint, but no later segment can follow a break.
export function restore(road, entry) {
  const [current, rewind, best] = entry;
  const moves = decodeMoves(current, road);
  const later = decodeMoves(rewind, road);
  const record = decodeMoves(best, road);
  const replay = travel(road, record);
  const live = travel(road, moves);
  check(travel(road, [...moves, ...later]) && live && replay);
  check(!record.length || replay.status === 'delivered');
  const ticks = record.length ? replay.state.ticks : Infinity;
  check(live.status !== 'delivered' || live.state.ticks >= ticks);
  return { moves, later: later.reverse(), record, best: ticks };
}

export const garage = {
  fresh: book => ({
    selected: book.orders.map(() => 0),
    routes: book.orders.map(() => courses.map(truck)),
  }),
  fits: () => true,
  encode: page => ({
    selected: page.selected,
    routes: page.routes.map(row => row.map(run => [
      run.moves.join(''), run.later.slice().reverse().join(''), run.record.join(''),
    ])),
  }),
  decode(book, value) {
    const n = book.orders.length;
    check(Array.isArray(value?.selected) && value.selected.length === n);
    check(value.selected.every(i => Number.isInteger(i) && i >= 0 && i < count));
    check(Array.isArray(value.routes) && value.routes.length === n);
    const routes = value.routes.map((row, i) => {
      check(Array.isArray(row) && row.length === count);
      return row.map((entry, j) => restore(course(book.orders[i], j), entry));
    });
    return { routes, selected: value.selected };
  },
};

export function checkpoint(run, index) {
  if (!Number.isInteger(index) || index < 0 || index >= run.moves.length) return false;
  run.later.push(...run.moves.splice(index).reverse());
  return true;
}

export function steer(road, run, move, replay = false) {
  if (replay && (move === undefined || move !== run.later.at(-1))) return false;
  const result = travel(road, [...run.moves, move]);
  if (!result) return false;
  if (replay) run.later.pop();
  else run.later.length = 0;
  run.moves.push(move);
  if (result.status === 'delivered' && result.state.ticks < run.best) {
    run.best = result.state.ticks;
    run.record = run.moves.slice();
  }
  return true;
}
