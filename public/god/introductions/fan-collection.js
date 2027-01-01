import { stages } from './fan-stages.js';
import { fanJobs } from './fan-pass.js';
import { choices, fanSteps, startFan, traceFan } from './fan-route.js';

// A performance fixes the next start time, even if a cheaper bus arrives
// earlier. Hence a minimum-fare link suffices to enumerate every order.
// Keep distinct contracts with the same order for home-based searches.
export function festivalDays(map) {
  const days = [];
  for (const [index, job] of fanJobs.entries()) {
    function expand(state) {
      const last = state.count === job.count;
      const ids = last ? [null] : stages.map((_, i) => i);
      for (const id of ids) {
        if (!last && stages[id].end > job.end) continue;
        const list = choices(map, job, state, id, true).list;
        if (!list.length) continue;
        const link = list.reduce((a, b) => a.cost < b.cost ||
          (a.cost === b.cost && a.legs.length <= b.legs.length) ? a : b);
        const plan = traceFan(map, job, [...fanSteps(state), [id, link.ids]]);
        if (!last) expand(plan);
        else days.push({
          index, home: job.home, plan, cost: plan.cost,
          ids: plan.rows.slice(0, -1).map(row => row.id),
        });
      }
    }
    expand(startFan(job));
  }
  return days;
}

const bit = id => 1n << BigInt(id);
const mask = ids => ids.reduce((bits, id) => bits | bit(id), 0n);
const better = (a, b, priority) => priority === 'fare'
  ? a.cost - b.cost || a.days.length - b.days.length
  : a.days.length - b.days.length || a.cost - b.cost;

// At most 36 targets. Branch on the rarest missing performance: every
// successful collection must include one of its days. Remaining stamps
// uniquely identify each subproblem, regardless of earlier trip order.
export function collectionPlan(days, targets, priority = 'days') {
  const wanted = [...new Set(targets)];
  if (!['days', 'fare'].includes(priority) || wanted.some(i => !Number.isInteger(i) || !stages[i])) return null;
  const goal = mask(wanted);
  const bySet = new Map();
  for (const day of days) {
    const covers = mask(day.ids) & goal;
    if (!covers) continue;
    const old = bySet.get(covers);
    if (!old || day.cost < old.cost) bySet.set(covers, day);
  }
  const choices = wanted.map(id => ({
    id, key: bit(id), items: [...bySet].filter(([bits]) => bits & bit(id)),
  })).sort((a, b) => a.items.length - b.items.length || a.id - b.id);
  const missing = choices.filter(c => !c.items.length).map(c => c.id);
  const memo = new Map([[0n, { days: [], cost: 0 }]]);
  function solve(left) {
    if (memo.has(left)) return memo.get(left);
    let best;
    const target = choices.find(c => c.key & left);
    for (const [covers, day] of target.items) {
      const tail = solve(left & ~covers);
      const next = { cost: day.cost + tail.cost, days: [day, ...tail.days] };
      if (!best || better(next, best, priority) < 0) best = next;
    }
    memo.set(left, best);
    return best;
  }
  const answer = solve(goal & ~mask(missing));
  const remaining = new Set(wanted);
  const rows = answer.days.map(day => {
    const fresh = day.ids.filter(i => remaining.delete(i));
    return { day, fresh };
  });
  return { cost: answer.cost, rows, missing };
}

export function collectionDesk(days, stamps) {
  const wanted = new Set(stages.map((_, i) => i).filter(i => !stamps.has(i)));
  let home = '', priority = 'days', cap = 0;
  function available() {
    return days.filter(day => (!home || day.home === home) && (!cap || day.cost <= cap));
  }
  function replace(ids) {
    wanted.clear();
    for (const id of ids) if (Number.isInteger(id) && stages[id] && !stamps.has(id)) wanted.add(id);
  }
  function toggle(id) {
    if (!Number.isInteger(id) || !stages[id] || stamps.has(id)) return false;
    if (!wanted.delete(id)) wanted.add(id);
    return true;
  }
  return {
    get targets() { return [...wanted].filter(id => !stamps.has(id)); },
    get home() { return home; },
    get cap() { return cap; },
    get priority() { return priority; },
    toggle, replace,
    depart(value) {
      if (value === '' || days.some(day => day.home === value)) home = value;
    },
    limit(value) {
      if (Number.isSafeInteger(value) && value >= 0) cap = value;
    },
    prefer(value) {
      if (['days', 'fare'].includes(value)) priority = value;
    },
    options(id) {
      return available().filter(day => day.ids.includes(id)).sort((a, b) =>
        a.cost - b.cost || a.plan.at - b.plan.at || a.index - b.index);
    },
    plan() { return collectionPlan(available(), this.targets, priority); },
  };
}
