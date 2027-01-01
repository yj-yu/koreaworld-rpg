import { initial, options } from './engine.js';
import { slot } from './shifts.js';

// Bookings strictly before the earliest available bus cannot affect
// a future choice. Keep bookings for vehicles still able to charge
// during that window, even when their own departure is scheduled later.
function key(state) {
  const earliest = Math.ceil(Math.min(...state.buses.map(bus => bus.ready)) / slot);
  const buses = state.buses.flatMap(bus => [bus.ready, bus.energy]);
  return [state.turn, ...buses, ...state.occupied.map(mask => mask >>> earliest)].join();
}

function stronger(a, b) {
  if (!b || a.duration !== b.duration) return !b || a.duration < b.duration;
  return a.clipped < b.clipped;
}

function lowerBound(scene, state, costs, fastest) {
  const stored = state.buses.reduce((sum, bus) => sum + bus.energy - scene.reserve, 0);
  const need = Math.max(0, costs[state.turn] - stored);
  return state.duration + Math.ceil(need / fastest) * slot;
}

export function solve(scene, origin = initial(scene)) {
  const costs = Array(scene.duties.length + 1).fill(0);
  for (let i = scene.duties.length - 1; i >= 0; i--) costs[i] = costs[i + 1] + scene.duties[i].cost;
  const fastest = Math.max(...scene.ports.map(port => port.rate));
  const seen = new Map(), route = [];
  let best = null;

  function visit(state) {
    if (state.turn === scene.duties.length) {
      if (stronger(state, best?.state)) best = { state, commands: route.slice() };
      return;
    }
    if (best) {
      const bound = lowerBound(scene, state, costs, fastest);
      if (bound > best.state.duration || (bound === best.state.duration && state.clipped >= best.state.clipped)) return;
    }
    const fingerprint = key(state);
    if (!stronger(state, seen.get(fingerprint))) return;
    seen.set(fingerprint, state);

    const choices = options(scene, state);
    choices.sort((a, b) => a.command.slots - b.command.slots || a.waste - b.waste ||
      b.added - a.added || a.command.start - b.command.start);
    for (const choice of choices) {
      route.push(choice.command);
      visit(choice.next);
      route.pop();
    }
  }
  visit(origin);
  return best;
}

export function guide(scene, record) {
  for (let index = record.turns.length; index >= 0; index--) {
    const state = index ? record.turns[index - 1].next : initial(scene);
    const plan = solve(scene, state);
    if (plan) return { ...plan, undo: record.turns.length - index };
  }
  return null;
}
