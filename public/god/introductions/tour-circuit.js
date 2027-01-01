import { dates } from './tour-dates.js';
import { journeys } from './tour-cover.js';
import { booking } from './tour-booking.js';

// A local ensemble goes home every night. The technician stays with the
// recording kit and travels to the next venue the following morning.
export const loadIn = 60;
export const firstCoach = 360;
export const returnBy = 1080;
const bit = i => 1 << i;
const byCost = (a, b) => a.cost - b.cost || a.minutes - b.minutes || b.margin - a.margin;
const byTime = (a, b) => a.minutes - b.minutes || byCost(a, b);
export function insert(list, item) {
  for (let i = list.length - 1; i >= 0; i--) {
    const other = list[i];
    if (other.cost === item.cost && other.minutes === item.minutes) {
      if (other.margin >= item.margin) return;
      list.splice(i, 1);
    } else if (other.cost <= item.cost && other.minutes <= item.minutes) return;
    else if (item.cost <= other.cost && item.minutes <= other.minutes) list.splice(i, 1);
  }
  list.push(item);
}

export function circuitNetwork(db) {
  const bookings = new Map(), links = new Map();
  function ensemble(i, cushion) {
    if (!bookings.has(i)) bookings.set(i, booking(db, i));
    const game = bookings.get(i);
    game.protect(cushion);
    const team = game.plans().within[0];
    return team ? { cost: team.cost, margin: team.margin, ids: team.members.map(m => m.ids) } : null;
  }
  function connection(from, to, cutoff, cushion) {
    const key = [from, to, cutoff, cushion].join('/');
    if (links.has(key)) return links.get(key);
    const list = [];
    if (from === to) {
      list.push({ from, to, cost: 0, minutes: 0, margin: Infinity, legs: [], ids: [] });
    } else for (const route of journeys(db, from, to, firstCoach, cutoff)) {
      if (route.margin < cushion) continue;
      insert(list, { ...route, from, to, minutes: route.end - route.start });
    }
    links.set(key, list.sort(byCost));
    return list;
  }
  return { ensemble, connection };
}

function seed(base) {
  return { city: base, mask: 0, rows: [], minutes: 0, cost: 0, margin: Infinity, fares: 0 };
}

function extend(plan, link, index, team) {
  return {
    city: link.to,
    mask: plan.mask | (team ? bit(index) : 0),
    rows: [...plan.rows, { index, link, team }],
    minutes: plan.minutes + link.minutes,
    cost: plan.cost + link.cost + (team?.cost || 0),
    fares: plan.fares + link.cost,
    margin: Math.min(plan.margin, link.margin, team?.margin ?? Infinity),
  };
}

export function routePlanner(network, contract) {
  const { base, slots, required, allowed, cushion, budget, limit } = contract;
  const mandatory = required.reduce((mask, i) => mask | bit(i), 0);
  const teams = new Map(allowed.map(i => [i, network.ensemble(i, cushion)]));
  function routes(city, i, day) {
    if (i === null) return network.connection(city, base, returnBy, cushion, day);
    return network.connection(city, dates[i].venue, dates[i].curtain - loadIn, cushion, day);
  }
  function choices(plan, i) {
    if (i !== null && (!teams.get(i) || (plan.mask & bit(i)))) return [];
    return routes(plan.city, i, plan.rows.length).map(link => extend(plan, link, i, teams.get(i)));
  }
  function reason(plan, i) {
    if (plan.mask & bit(i)) return 'repeat';
    if (!teams.get(i)) return 'ensemble';
    if (!routes(plan.city, i, plan.rows.length).length) return 'coach';
    return null;
  }
  // A prefix fixes the concert order, not the coach tickets. Reconsider
  // every leg to avoid trapping the player on a slow first departure.
  function* search(prefix = [], complete = true) {
    let ticks = 0;
    if (!Array.isArray(prefix) || prefix.length > slots || prefix.some(i => !teams.has(i))) return null;
    let layer = [[seed(base)]];
    const length = complete ? slots : prefix.length;
    for (let day = 0; day < length; day++) {
      const next = new Map();
      const options = day < prefix.length ? [prefix[day]] : allowed;
      for (const bucket of layer) {
        if (++ticks % 100 === 0) yield day;
        const plan = bucket[0];
        for (const i of options) {
          if (reason(plan, i)) continue;
          const mask = plan.mask | bit(i);
          if (required.filter(j => !(mask & bit(j))).length > slots - day - 1) continue;
          // Tomorrow's travel depends on the current venue and visited
          // set only. Keep each non-dominated time/fare combination.
          const key = mask + '/' + dates[i].venue;
          if (!next.has(key)) next.set(key, []);
          const group = next.get(key);
          for (const previous of bucket) for (const option of choices(previous, i)) insert(group, option);
        }
      }
      layer = next.values();
    }
    const frontier = [];
    for (const bucket of layer) for (const plan of bucket) {
      if (length < slots) insert(frontier, plan);
      else if ((plan.mask & mandatory) === mandatory) {
        for (const option of choices(plan, null)) insert(frontier, option);
      }
    }
    frontier.sort(byCost);
    const feasible = frontier.filter(p => p.cost <= budget && p.minutes <= limit);
    const quickest = feasible.slice().sort(byTime)[0];
    return { frontier, feasible, cheapest: feasible[0], quickest };
  }
  function solve(prefix, complete) {
    const iterator = search(prefix, complete);
    let step;
    do { step = iterator.next(); } while (!step.done);
    return step.value;
  }
  async function suggest(prefix, live, progress) {
    const iterator = search(prefix);
    while (live()) {
      const start = performance.now();
      let step;
      do {
        step = iterator.next();
        if (step.done) return step.value;
      } while (performance.now() - start < 14);
      progress(step.value);
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    return null;
  }
  function inspect(prefix) {
    let plan = seed(base);
    for (const i of prefix) {
      const error = reason(plan, i);
      if (error) return { error, i };
      plan = choices(plan, i)[0];
    }
    if (required.filter(i => !(plan.mask & bit(i))).length > slots - prefix.length) return { error: 'required' };
    if (prefix.length === slots && !routes(plan.city, null, plan.rows.length).length) return { error: 'return' };
    const result = solve(prefix, false);
    return { ...result, error: result.feasible.length ? null : 'limits' };
  }
  return { solve, inspect, suggest };
}

export const stops = plan => plan.rows.filter(row => row.team).map(row => row.index);
