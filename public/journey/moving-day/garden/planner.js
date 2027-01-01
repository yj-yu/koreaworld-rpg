import { nearest, routings } from './water.js';

function count(mask) {
  let total = 0;
  for (; mask; mask &= mask - 1) total++;
  return total;
}

export function begin(garden) {
  return { day: 0, left: garden.crops.map(crop => crop.need), resting: 0 };
}

export function diagnosis(garden, state, mask) {
  if (state.day >= garden.sunlight.length) return 'over';
  if (count(mask) > garden.capacity) return 'capacity';
  if (mask & ~garden.sunlight[state.day]) return 'shade';
  if (mask & state.resting) return 'rest';
  if (state.left.some((n, i) => n === 0 && mask & (1 << i))) return 'full';
  return null;
}

function tomorrow(garden, state, mask) {
  const left = state.left.slice();
  let resting = 0;
  for (let i = 0; i < left.length; i++) {
    if (!(mask & (1 << i))) continue;
    left[i]--;
    if (garden.crops[i].rest) resting |= 1 << i;
  }
  return { day: state.day + 1, left, resting };
}

// Prune a calendar when a crop cannot possibly get enough remaining sunny
// days even if no other pot draws water. A rest day also spans dry weather.
function hasTime(garden, state) {
  const { day, left, resting } = state;
  const daysLeft = garden.sunlight.length - day;
  if (left.reduce((sum, n) => sum + n, 0) > daysLeft * garden.capacity) return false;
  return left.every((need, i) => {
    const bit = 1 << i;
    const start = day + (resting & bit ? 1 : 0);
    for (let d = start; need && d < garden.sunlight.length; d++) {
      if (garden.sunlight[d] & bit) {
        need--;
        if (garden.crops[i].rest) d++;
      }
    }
    return need === 0;
  });
}

const cache = new WeakMap();

export function planner(garden) {
  if (cache.has(garden)) return cache.get(garden);
  const paths = routings(garden.plan);
  const masks = [...paths.keys()].filter(mask => count(mask) <= garden.capacity)
    .sort((a, b) => count(b) - count(a));
  const memo = new Map();
  function possible(state) {
    if (state.left.every(n => n === 0)) return true;
    const key = [state.day, state.resting, ...state.left].join('/');
    if (memo.has(key)) return memo.get(key);
    const result = hasTime(garden, state) && masks.some(mask =>
      !diagnosis(garden, state, mask) && possible(tomorrow(garden, state, mask)));
    memo.set(key, result);
    return result;
  }
  function check(state, mask) {
    const error = diagnosis(garden, state, mask);
    if (error) return { error };
    if (!paths.has(mask)) return { error: 'route' };
    const next = tomorrow(garden, state, mask);
    if (!possible(next)) return { error: 'future' };
    return { next };
  }
  function advice(state, board) {
    if (state.left.every(n => n === 0)) return null;
    let best = null;
    for (const mask of masks) {
      if (best && count(mask) < count(best.mask)) break;
      if (check(state, mask).error) continue;
      const pick = nearest(garden.plan, board, paths.get(mask));
      if (!best || pick.cost < best.cost) best = { mask, ...pick };
      if (!best.cost) break;
    }
    return best;
  }
  const solver = { check, advice, possible };
  cache.set(garden, solver);
  return solver;
}
