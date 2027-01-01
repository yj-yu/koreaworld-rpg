import { previews, outcome } from './engine.js';
import { places } from './network.js';
import { neighbors } from './neighbors.js';

// The board suggests short trips, never an automatic play-through. Only
// moving, handing over a carried parcel and one initial break are simulated.
// All the quoted destinations, including intermediate stops, use step rules.
const breaks = new Set(['rest', 'eat', 'soup', 'umbrella', 'alarm', 'bath']);
export const maxLegs = 4;

export function targets(s) {
  const ids = new Set(['home']);
  if (s.carry) ids.add(neighbors[s.carry].to);
  for (const id of Object.keys(places)) ids.add(id);
  ids.delete(s.at);
  return [...ids];
}

function* extend(branch, target, config) {
  const { state, visited, actions, legs } = branch;
  const recipient = state.carry && neighbors[state.carry].to === state.at;
  for (const { action, state: next } of previews(state)) {
    if (action.loses || action.kind === 'return') continue;
    if (action.kind === 'give') {
      yield { ...branch, state: next, actions: [...actions, action] };
      continue;
    }
    if (recipient) continue;
    if (next.at === state.at) {
      if (actions.length || !config.pause || !breaks.has(action.kind)) continue;
      if (action.kind === 'umbrella' && config.noSpending) continue;
    } else {
      if (visited.includes(next.at) || legs >= maxLegs) continue;
      if (next.at === 'home' && target !== 'home') continue;
      if (action.kind === 'taxi' && config.noTaxi) continue;
      if (config.noWalk && action.kind === 'walk') continue;
    }
    if (config.noSpending && action.cost) continue;
    const moved = state.at !== next.at;
    yield {
      state: next, actions: [...actions, action],
      visited: moved ? [...visited, next.at] : visited,
      legs: legs + Number(moved)
    };
  }
}

// Keep competing tradeoffs. A cheaper arrival with exhausted legs does
// not displace an expensive route that leaves enough energy for a walk.
function dominates(a, b) {
  return a.minute <= b.minute && a.cash >= b.cash && a.walked <= b.walked &&
    a.energy >= b.energy && a.transfers >= b.transfers &&
    a.done.length >= b.done.length && (!b.bridge || a.bridge) &&
    (!b.train || a.train) && (!b.bathed || a.bathed);
}

function collect(front, path) {
  if (front.some(other => dominates(other.state, path.state))) return;
  for (let i = front.length - 1; i >= 0; i--) {
    if (dominates(path.state, front[i].state)) front.splice(i, 1);
  }
  front.push(path);
}

function* explore(initial, target, config, result) {
  const stack = [{ state: initial, actions: [], visited: [initial.at], legs: 0 }];
  while (stack.length) {
    const branch = stack.pop();
    if (branch.state.at === target) {
      if (!branch.state.carry || neighbors[branch.state.carry].to !== target) {
        const complete = target === 'home' && outcome(branch.state) === 'won';
        collect(complete ? result.success : result.arrival, branch);
        continue;
      }
    }
    if (branch.legs === maxLegs && branch.state.at !== target) continue;
    for (const path of extend(branch, target, config)) stack.push(path);
    yield;
  }
}

export const priorities = {
  quick: (a, b) => a.minute - b.minute,
  cheap: (a, b) => b.cash - a.cash,
  easy: (a, b) => a.walked - b.walked,
  fresh: (a, b) => b.energy - a.energy
};

export function shortlist(results, order = 'quick') {
  const pool = results.success.length ? results.success : results.arrival;
  const sorted = [...pool].sort(({ state: a }, { state: b }) =>
    priorities[order](a, b) || priorities.quick(a, b) || priorities.cheap(a, b) ||
    priorities.fresh(a, b) || priorities.easy(a, b));
  // Prefer different first decisions, then show other ways to finish.
  const first = new Set(), choices = [], others = [];
  for (const plan of sorted) {
    const key = plan.actions[0].key;
    (first.has(key) ? others : choices).push(plan);
    first.add(key);
  }
  return [...choices, ...others].slice(0, 4);
}

export async function plan(initial, target, config = {}, {
  active = () => true, pause = () => new Promise(resolve => setTimeout(resolve, 0))
} = {}) {
  if (!targets(initial).includes(target)) throw new RangeError('Unknown destination');
  const result = { success: [], arrival: [] };
  if (!active()) return null;
  let last = performance.now();
  for (const ignored of explore(initial, target, config, result)) {
    if (performance.now() - last < 7) continue;
    await pause();
    if (!active()) return null;
    last = performance.now();
  }
  return result;
}
