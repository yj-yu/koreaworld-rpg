import { buildHall, hall, hallCount } from './halls.js';
import { solve, survey } from './simulation.js';

// A design code carries bounded numeric data only. Corridors keep the
// authored topology. No custom markup, saved moves or scores are imported.
export function template(level) {
  const board = hall(level);
  return {
    v: 1, level, budget: board.budget,
    flows: board.riders.map(r => [r.goal, r.offset, r.due, Number(r.stepFree)]),
    slots: board.forks.map(node => board.capacity[node]),
    edges: board.edges.map(e => [e.duration, e.closes ?? -1, Number(Boolean(e.stairs))])
  };
}

const integer = (n, min, max) => Number.isInteger(n) && min <= n && n <= max;
const tuple = (row, n) => Array.isArray(row) && row.length === n;
const bit = n => n === 0 || n === 1;

export function loadDesign(text) {
  if (typeof text !== 'string' || text.length > 2048) return { error: 'format' };
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { error: 'format' };
  }
  if (data?.v !== 1 || !integer(data.level, 0, hallCount - 1) ||
      Object.keys(data).some(k => !['v','level','budget','flows','slots','edges'].includes(k))) {
    return { error: 'format' };
  }
  const base = hall(data.level);
  if (!integer(data.budget, 1, 3 * base.forks.length)) return { error: 'budget' };
  if (!tuple(data.slots, base.forks.length) || data.slots.some(n => !integer(n, 1, 3))) return { error: 'slots' };
  if (!tuple(data.flows, base.riders.length) || data.flows.some(r =>
    !tuple(r, 4) || !base.goals.includes(r[0]) || !integer(r[1], 0, 120) ||
    !integer(r[2], 1, 600) || !bit(r[3]))) return { error: 'flows' };
  if (!tuple(data.edges, base.edges.length) || data.edges.some(e =>
    !tuple(e, 3) || !integer(e[0], 1, 90) || !integer(e[1], -1, 600) || !bit(e[2]))) return { error: 'edges' };
  return { data };
}

export function customHall(data) {
  const base = hall(data.level);
  const riders = data.flows.map(([goal, offset, due, free], index) => ({
    start: base.riders[index].start, goal, offset, due, stepFree: Boolean(free)
  }));
  const edges = data.edges.map(([duration, closes, stairs], index) => ({
    ...base.edges[index], duration, closes: closes === -1 ? undefined : closes, stairs: Boolean(stairs)
  }));
  return buildHall(data.level, {
    budget: data.budget, riders, edges, slots: Object.fromEntries(base.forks.map((node, i) => [node, data.slots[i]])),
    note: ['직접 설계한 안내판 시험이에요. 캠페인 기록은 바뀌지 않아요.',
      'Testing a custom hall. Campaign records stay unchanged.'],
    tip: ['발자취를 확인한 뒤 설계실로 돌아가 시간을 바꿀 수 있어요.',
      'Check the route trace, then return to the editor to adjust timing.']
  });
}

// Find a reason the board fails before suggesting more signs. Testing
// a single flow separates unreachable exits from conflicts at a shared fork.
function diagnose(board, hold) {
  for (const [index, rider] of board.riders.entries()) {
    const solo = {
      ...board, riders: [rider], goals: [rider.goal],
      budget: board.forks.length
    };
    const delayed = index === 0 && hold;
    if (solve(solo, [], delayed)) continue;
    if (solve({ ...solo, riders: [{ ...rider, due: 2000 }] }, [], delayed)) return { error: 'late', index };
    if (rider.stepFree && solve({ ...solo, riders: [{ ...rider, stepFree: false }] }, [], delayed)) {
      return { error: 'stairs', index };
    }
    const noGates = buildHall(board.level, { ...solo, edges: board.edges.map(e => ({ ...e, closes: undefined })) });
    if (solve(noGates, [], delayed)) return { error: 'gate', index };
    return { error: 'path', index };
  }
  const expanded = { ...board, capacity: board.capacity.map(() => 3), budget: 3 * board.forks.length };
  return { error: solve(expanded, [], hold) ? 'slots' : 'conflict' };
}

// One pass tracks the smallest stock that could solve the hall and
// the earliest arrival that the designer's current stock can achieve.
export function verify(board, hold) {
  const { best, minimum } = survey(board, hold);
  if (!Number.isFinite(minimum)) return diagnose(board, hold);
  if (!best) return { error: 'budget', minimum };
  return { minimum, seconds: best.seconds, used: best.keys.length };
}
