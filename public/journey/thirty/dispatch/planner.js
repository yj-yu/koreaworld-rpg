import { advance, available, initial, issues, result } from './engine.js';

function better(next, best) {
  if (!best || next.delay !== best.delay) return !best || next.delay < best.delay;
  if (next.totalWait !== best.totalWait) return next.totalWait < best.totalWait;
  return next.tokens > best.tokens;
}

// A successful continuation minimises cumulative terminal delay, then
// passenger waiting, then signal passes used. Queue positions and the
// previous timetable determine every decision still available. Histories
// already beyond a goal do not re-enter this search.
export function solve(scene, origin = initial(scene)) {
  const visited = new Map();
  let best = null;
  const commands = [];
  function visit(state) {
    if (issues(scene, state).length || (best && state.delay > best.state.delay)) return;
    if (state.bus === scene.fleet.length) {
      if (result(scene, state) && better(state, best?.state)) {
        best = { commands: [...commands], state };
      }
      return;
    }
    const key = [state.bus, state.tokens, ...state.stamps, ...state.served].join(',');
    if (visited.has(key) && !better(state, visited.get(key))) return;
    visited.set(key, state);
    for (const action of available(scene, state)) {
      const next = advance(scene, state, action.key);
      commands.push(action.key);
      visit(next);
      commands.pop();
    }
  }
  visit(origin);
  return best;
}

// Find the most recent recoverable position. Report the rewind distance
// separately. A hint never rewrites a user's schedule on its own.
export function guide(scene, replayed) {
  for (let index = replayed.trips.length; index >= 0; index--) {
    const state = index ? replayed.trips[index - 1].next : initial(scene);
    const plan = solve(scene, state);
    if (plan) return { ...plan, undo: replayed.trips.length - index };
  }
  return null;
}
