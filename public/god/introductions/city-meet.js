import { addOutcome } from './city-contracts.js';
import { appointments, startDay, take, tickets } from './city-calendar.js';

// Each party travels independently. The last conversation is shared,
// starts when both have arrived, and takes the longer introduction.
function jointEnd(a, b) {
  const first = a.log.at(-1);
  const second = b.log.at(-1);
  if (!first || !second || first.to !== second.to ||
      first.key.slice(0, -1) !== second.key.slice(0, -1)) return null;
  const begin = Math.max(first.begin, second.begin);
  const end = begin + Math.max(first.end - first.begin, second.end - second.begin);
  if (end > first.window.end || end > second.window.end) return null;
  for (let i = 0; i < a.log.length - 1; i++) {
    for (const other of b.log) if (a.log[i].to === other.to) return null;
  }
  return end;
}

export function joinMeeting(a, b) {
  const end = jointEnd(a, b);
  if (end === null) return null;
  const first = a.log.at(-1);
  const second = b.log.at(-1);
  const begin = Math.max(first.begin, second.begin);
  return {
    begin, end, used: tickets * 2 - a.left - b.left, walk: a.walk + b.walk,
    gap: Math.abs(first.arrive - second.arrive),
    waiting: [begin - first.arrive, begin - second.arrive],
  };
}

export function rankMeeting(a, b, goal) {
  const time = a.end - b.end;
  const walk = a.walk - b.walk;
  const gap = a.gap - b.gap;
  if (goal === 'together') return gap || time || a.used - b.used || walk;
  if (goal === 'walk') return walk || time || gap || a.used - b.used;
  return time || gap || a.used - b.used || walk;
}

// Visit once per origin, sharing prefixes across all possible hosts.
// Keep later departures too. A faster path can have a worse arrival gap.
function routesFrom(graph, missions) {
  const { day, start } = missions[0];
  const targets = new Map(missions.map(m => [m.target, m]));
  const depth = Math.max(...missions.map(m => m.length));
  const found = new Map(missions.map(m => [m, []]));
  function visit(state) {
    const hops = state.log.length - 1;
    const mission = targets.get(state.at);
    if (mission?.length === hops) found.get(mission).push(state);
    if (hops === depth) return;
    for (const m of appointments(graph, day, start, state)) {
      if (m.late || hops + 1 === depth && targets.get(m.to)?.length !== depth) continue;
      visit(take(state, m));
    }
  }
  visit(startDay());
  return found;
}

function groupBy(rows, key) {
  const buckets = new Map();
  for (const row of rows) {
    const id = row[key];
    if (!buckets.has(id)) buckets.set(id, []);
    buckets.get(id).push(row);
  }
  return [...buckets.values()];
}

export function meetPlans(graph, pair) {
  const [left, right] = pair.missions.map(m => routesFrom(graph, [m]).get(m));
  const plans = [];
  for (const a of left) {
    for (const b of right) {
      if (tickets * 2 - a.left - b.left > pair.budget) continue;
      const result = joinMeeting(a, b);
      if (result) plans.push({ paths: [a, b].map(s => s.log.map(m => m.key)), result });
    }
  }
  return plans;
}

export async function meetMissions(graph, rows, { signal, pause } = {}) {
  const hosts = groupBy(rows, 'target').filter(group => group.length > 1);
  const sources = groupBy(hosts.flat(), 'start');
  const routes = new Map();
  const pairs = [];
  let progress = 0;
  async function tick() {
    if (pause) await pause(++progress, hosts.length + sources.length);
    signal?.throwIfAborted();
  }
  signal?.throwIfAborted();
  for (const group of sources) {
    for (const [mission, states] of routesFrom(graph, group)) routes.set(mission, states);
    await tick();
  }
  for (const host of hosts) {
    let slice = 0;
    for (const [i, first] of host.entries()) {
      for (const second of host.slice(i + 1)) {
        if (++slice % 40 === 0 && pause) {
          await pause(progress, hosts.length + sources.length);
          signal?.throwIfAborted();
        }
        let minimum = Infinity;
        const front = [];
        for (const a of routes.get(first)) {
          for (const b of routes.get(second)) {
            const used = tickets * 2 - a.left - b.left;
            if (used > 3 || used > minimum + 1) continue;
            const end = jointEnd(a, b);
            if (end === null) continue;
            minimum = Math.min(minimum, used);
            const gap = Math.abs(a.log.at(-1).arrive - b.log.at(-1).arrive);
            addOutcome(front, end, used, gap, a.walk + b.walk);
          }
        }
        if (Number.isFinite(minimum)) {
          const budget = Math.min(3, minimum + 1);
          pairs.push({ front: front.filter(option => option.used <= budget), missions: [first, second], target: first.target, day: first.day,
            budget, length: first.length + second.length });
        }
      }
    }
    await tick();
  }
  return pairs.sort((a, b) => a.length - b.length || a.target - b.target ||
    a.missions[0].start - b.missions[0].start || a.missions[1].start - b.missions[1].start);
}
