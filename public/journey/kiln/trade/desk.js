import { district, room } from './district.js';
import { action, advance, trace } from './round.js';
import { guide, stacks, offers, goals } from './planner.js';

// This working copy is tied to the exact shift at which departure
// was offered. The village ledger is always the authority on commit.
export function desk(plan, state) {
  const map = district(plan, state);
  if (!map) return null;
  const start = state.month * 3 + state.shift;
  let cargo = [], path = '', redo = '', goal = 'early', listings;
  function edit(stack) {
    if (path.length || !room(map, stack)) return false;
    cargo = stack.slice();
    redo = '';
    return true;
  }
  function move(key) {
    const run = trace(map, cargo, path);
    if (!run || !advance(map, run.state, key).next) return false;
    path += key;
    redo = '';
    return true;
  }
  function back() {
    if (!path) return false;
    redo = path.at(-1) + redo;
    path = path.slice(0, -1);
    return true;
  }
  function forward() {
    if (!redo) return false;
    path += redo[0];
    redo = redo.slice(1);
    return true;
  }
  function reset() {
    path = redo = '';
    return true;
  }
  function submit(log) {
    if (log.plan !== plan || !trace(map, cargo, path)?.state.done) return false;
    const { past, draft } = log.current();
    const now = draft.state;
    if (now.month !== past.state.month || now.month * 3 + now.shift !== start) return false;
    // An undo followed by an alternate schedule could have changed the
    // stock or closed stalls while leaving the shift number unchanged.
    if (now.finished.some((n, i) => n !== map.stock[i]) || district(plan, now).closed !== map.closed) return false;
    return log.enqueue(action(cargo, path));
  }
  function sample() {
    listings ??= stacks(map);
    return offers(listings, goal);
  }
  return {
    map, edit, move, back, forward, reset, submit, sample,
    get cargo() { return cargo.slice(); },
    get path() { return path; },
    get goal() { return goal; },
    get redoable() { return !!redo; },
    get run() { return trace(map, cargo, path); },
    setGoal(next) {
      if (!goals.includes(next)) return false;
      goal = next;
      return true;
    },
    hint: () => guide(map, cargo, path, goal),
  };
}
