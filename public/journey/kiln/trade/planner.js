import { closing, maxCargo, room } from './district.js';
import { advance, leave, trace } from './round.js';

export const goals = ['early', 'coins', 'clay', 'wood', 'water'];

// Different orders reaching the same stall with the same visited mask
// have identical goods, rewards and future options. All windows permit
// waiting, so retain the earliest arrival for each such pair.
export function choices(map, initial) {
  if (!initial) return [];
  const buckets = Array.from({ length: closing + 1 }, () => []);
  const reached = new Map();
  const finals = [];
  function push(state, path) {
    const id = state.mask * 10 + state.at;
    if ((reached.get(id) ?? Infinity) <= state.time) return;
    reached.set(id, state.time);
    buckets[state.time].push({ state, path, id });
  }
  push(initial, '');
  buckets.forEach((items, time) => {
    for (const { state, path, id } of items) {
      if (time !== reached.get(id)) continue;
      if (state.done) {
        finals.push({ path, time, gains: state.gains, mask: state.mask });
        continue;
      }
      const keys = map.links[state.at].map(edge => String(edge.to));
      if (state.rack.length) keys.unshift('x');
      for (const key of keys) {
        const { next } = advance(map, state, key);
        if (next) push(next, path + key);
      }
    }
  });
  return finals;
}

export function compare(a, b, goal) {
  return (goal === 'early' ? 0 : b.gains[goal] - a.gains[goal]) ||
    a.time - b.time || b.gains.coins - a.gains.coins || a.path.length - b.path.length ||
    (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}

export function guide(map, cargo, path, goal) {
  if (!goals.includes(goal)) return null;
  const run = trace(map, cargo, path);
  if (!run || run.state.done) return null;
  for (let i = path.length; i >= 0; i--) {
    const options = choices(map, run.frames[i]);
    if (!options.length) continue;
    const best = options.sort((a, b) => compare(a, b, goal))[0];
    return { ...best, undo: path.length - i, count: options.length };
  }
  return null;
}

// The same cargo may be impossible in one order and profitable in
// another. Search each unique stack once, including repeated shapes.
export function stacks(map, minimum = 1) {
  const result = [];
  function extend(rack) {
    if (rack.length >= minimum && rack.length) {
      const routes = choices(map, leave(map, rack));
      if (routes.length) result.push({ rack, routes });
    }
    if (rack.length >= maxCargo) return;
    for (let i = 0; i < 3; i++) {
      const trial = rack.concat(i);
      if (room(map, trial)) extend(trial);
    }
  }
  extend([]);
  return result;
}

export function offers(list, goal) {
  return list.map(({ rack, routes }) => {
    const sorted = routes.slice().sort((a, b) => compare(a, b, goal));
    return { rack, ...sorted[0], count: sorted.length };
  }).sort((a, b) => compare(a, b, goal));
}
