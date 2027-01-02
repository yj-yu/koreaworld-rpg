import { alternatives, fracture, project } from './fragments.js';

export function fit(puzzle, fixed) {
  if (!Array.isArray(fixed) || fixed.length !== puzzle.fragments.length) return null;
  const mounts = [];
  let used = 0, wrong = 0;
  for (const [id, pose] of fixed.entries()) {
    if (pose === null) {
      mounts.push(null);
      continue;
    }
    const piece = project(puzzle, id, pose?.rotation, pose?.anchor);
    if (!piece || (piece.mask & used)) return null;
    mounts.push(piece);
    used |= piece.mask;
    wrong += piece.wrong;
  }
  const count = mounts.filter(Boolean).length;
  return { mounts, count, used, wrong, complete: !wrong && count === fixed.length };
}

// Search by the most constrained fragment. Different pieces can carry
// identical symbols. Every exact cover is accepted, including one made
// by exchanging identical fragments. The hints preserve existing work.
export function resolver(puzzle) {
  const options = alternatives(puzzle);
  const all = (1 << options.length) - 1;
  const starts = Array.from({ length: 24 }, () => []);
  for (const variants of options) {
    for (const pose of variants) starts[pose.anchor].push(pose);
  }
  function solve(fixed) {
    const board = fit(puzzle, fixed);
    if (!board || board.wrong) return null;
    const remaining = board.mounts.reduce((mask, item, i) => item ? mask ^ (1 << i) : mask, all);
    const memo = new Map();
    function visit(left, used) {
      if (!left) return { steps: [], count: 1 };
      const key = left * 16777216 + used;
      if (memo.has(key)) return memo.get(key);
      // The first open square must be the first cell of some free piece.
      // This bound prevents large searches when a guest repeats one mark.
      const empty = ~used & 0xffffff;
      const first = 31 - Math.clz32(empty & -empty);
      let choices = starts[first].filter(item => (left & (1 << item.id)) && !(item.mask & used));
      for (let id = 0; id < options.length; id++) {
        if (!(left & (1 << id))) continue;
        const possible = options[id].filter(item => !(item.mask & used));
        if (possible.length < choices.length) choices = possible;
        if (!possible.length) break;
      }
      let answer = null;
      for (const pose of choices) {
        const tail = visit(left ^ (1 << pose.id), used | pose.mask);
        if (!tail) continue;
        if (!answer) answer = { steps: [pose, ...tail.steps], count: tail.count };
        else answer.count += tail.count;
      }
      memo.set(key, answer);
      return answer;
    }
    return visit(remaining, board.used);
  }
  function advice(fixed) {
    const solution = solve(fixed);
    if (solution) return solution.steps.length ? { type: 'place', ...solution.steps[0] } : { type: 'finish' };
    // A mismatch can always be lifted. A seemingly correct placement
    // may still cut off the last slot. Trace the first impossible prefix.
    const prefix = fixed.map(() => null);
    for (let i = 0; i < fixed.length; i++) {
      if (fixed[i] === null) continue;
      prefix[i] = fixed[i];
      if (!solve(prefix)) return { type: 'lift', id: i };
    }
    return null;
  }
  return { solve, advice };
}

export function repair(order) {
  const puzzle = fracture(order);
  const solver = resolver(puzzle);
  const initial = puzzle.fragments.map(() => null);
  let fixed = initial, selected = 0, rotation = 0, hints = 0;
  const past = [], future = [];
  const board = () => fit(puzzle, fixed);
  function choose(id) {
    if (!Number.isInteger(id) || !puzzle.fragments[id]) return false;
    selected = id;
    rotation = fixed[id]?.rotation ?? 0;
    return true;
  }
  function inspect(anchor) {
    const piece = project(puzzle, selected, rotation, anchor);
    if (!piece) return { reason: 'edge' };
    const { mounts } = board();
    const clash = mounts.find(other => other && other.id !== selected && (other.mask & piece.mask));
    if (clash) return { reason: 'clash', id: clash.id, piece };
    return { reason: 'ok', piece };
  }
  function replace(next) {
    past.push(fixed);
    if (past.length > 80) past.shift();
    future.length = 0;
    fixed = next;
  }
  function place(anchor) {
    const probe = inspect(anchor);
    if (probe.reason !== 'ok') return probe.reason;
    if (fixed[selected]?.anchor === anchor && fixed[selected]?.rotation === rotation) return 'same';
    const next = fixed.slice();
    next[selected] = { rotation, anchor };
    replace(next);
    const free = fixed.indexOf(null);
    if (free >= 0) choose(free);
    return 'ok';
  }
  function remove() {
    if (!fixed[selected]) return false;
    const next = fixed.slice();
    next[selected] = null;
    replace(next);
    rotation = 0;
    return true;
  }
  function move(from, to) {
    if (!from.length) return false;
    to.push(fixed);
    fixed = from.pop();
    choose(Math.max(0, fixed.indexOf(null)));
    return true;
  }
  function hint() {
    const action = solver.advice(fixed);
    if (!action || action.type === 'finish') return action;
    hints++;
    choose(action.id);
    if (action.type === 'place') rotation = action.rotation;
    return action;
  }
  function clear() {
    fixed = initial;
    past.length = 0;
    future.length = 0;
    hints = 0;
    choose(0);
  }
  return {
    puzzle, choose, inspect, place, remove, hint, clear,
    spin() { rotation = (rotation + 1) % 4; },
    undo: () => move(past, future), redo: () => move(future, past),
    get selected() { return selected; },
    get rotation() { return rotation; },
    get board() { return board(); },
    get hints() { return hints; },
    get undoable() { return past.length > 0; },
    get redoable() { return future.length > 0; },
  };
}
