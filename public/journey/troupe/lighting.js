import { cell, location, plot, turn, shine, valid } from './optics.js';

// All fixtures rotate independently. Build the complete set of solutions
// once, then compute the forward detents from any live configuration.
export function solutions(plan) {
  const wins = [];
  function test(prefix) {
    if (prefix.length === plan.knobs.length) {
      if (shine(plan, prefix, false).complete) wins.push(prefix);
      return;
    }
    const item = plan.board[plan.knobs[prefix.length]];
    for (let i = 0; i < item.count; i++) test(prefix + i);
  }
  test('');
  return wins;
}

export function directions(plan, start, wins) {
  if (!valid(plan, start)) return null;
  let best = null;
  for (const finish of wins) {
    const steps = [];
    for (const [i, at] of plan.knobs.entries()) {
      const n = plan.board[at].count;
      const delta = (Number(finish[i]) - Number(start[i]) + n) % n;
      for (let j = 0; j < delta; j++) steps.push(at);
    }
    if (!best || steps.length < best.length) best = steps;
  }
  return best;
}

export function boardFor(text) {
  const plan = plot(text);
  if (!plan || shine(plan, plan.start, false).complete) return null;
  const wins = solutions(plan);
  if (!wins.length) return null;
  const par = directions(plan, plan.start, wins).length;
  return { plan, wins, par, text };
}

export const moveLimit = 120;
export function lighting(board) {
  const { plan, wins, par, text } = board;
  const states = [plan.start], moves = [];
  let index = 0;
  const state = () => states[index];
  function seek(position) {
    if (!Number.isInteger(position) || position < 0 || position >= states.length) return false;
    index = position;
    return true;
  }
  function rotate(at) {
    if (index === moveLimit || !Number.isInteger(at) || wins.includes(state())) return false;
    const next = turn(plan, state(), at);
    if (!next) return false;
    states.splice(index + 1, Infinity, next);
    moves.splice(index, Infinity, at);
    index++;
    return true;
  }
  function route() {
    return directions(plan, state(), wins);
  }
  function hint() {
    const remaining = route();
    if (!remaining.length || remaining.length + index > moveLimit) return null;
    const lit = shine(plan, state(), false).masks;
    // Prefer a lit optic so the first change is visible.
    return remaining.find(at => lit[at]) ?? remaining[0];
  }
  return {
    plan, par, rotate, seek, hint, route,
    get report() {
      const beam = shine(plan, state());
      return { ...beam, turns: index, stars: !beam.complete ? 0 : index === par ? 3 : index <= par + 2 ? 2 : 1 };
    },
    get state() { return state(); },
    get moves() { return moves.slice(); },
    get code() { return 'STL1/' + text + '/' + moves.slice(0, index).map(location).join(''); },
  };
}

export function restoreLights(code, known) {
  if (typeof code !== 'string' || code.length > 550) return null;
  const [tag, text, path, extra] = code.split('/');
  if (tag !== 'STL1' || !text || path == null || path.length % 2 || path.length > 2 * moveLimit ||
      extra !== undefined || (known && known.text !== text)) return null;
  const board = known || boardFor(text);
  if (!board) return null;
  const game = lighting(board);
  for (let i = 0; i < path.length; i += 2) {
    if (!game.rotate(cell(path.slice(i, i + 2)))) return null;
  }
  return game.code === code ? game : null;
}
