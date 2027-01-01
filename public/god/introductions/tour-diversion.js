import { transfer } from './dispatch-route.js';
import { journeys } from './tour-cover.js';
import { insert, loadIn, returnBy, routePlanner, stops } from './tour-circuit.js';
import { concertRun, readSeries, series } from './tour-series.js';
import { dates } from './tour-dates.js';

// A baggage slot is withdrawn just as boarding opens. Passenger
// reservations are unaffected. Unused baggage tickets are refundable.
export function outages(run) {
  if (run.repair) return [];
  return run.plan.rows.flatMap(({ link }, day) => day < run.shows.length ? [] :
    link.legs.map((coach, leg) => ({ day, leg, coach })));
}

export function replacementLinks(db, broken, incident, to, cutoff, cushion) {
  const { leg, coach } = incident;
  const from = broken.from;
  const ready = coach.depart + transfer;
  const list = [];
  // Only a single ride remains after reaching the interchange.
  if (leg === 1) {
    const first = broken.legs[0];
    if (first.to === to && ready + cushion <= cutoff) {
      list.push({ from, to, legs: [first], ids: [first.id], cost: first.fare,
        start: first.depart, end: first.arrive, minutes: first.arrive - first.depart,
        margin: cutoff - ready });
    }
    for (const second of db.outgoing.get(first.to) || []) {
      if (second.to !== to || second.depart < ready || second.arrive > cutoff) continue;
      const margin = Math.min(second.depart - first.arrive - transfer, cutoff - second.arrive);
      if (margin < cushion) continue;
      list.push({ from, to, legs: [first, second], ids: [first.id, second.id],
        cost: first.fare + second.fare, start: first.depart, end: second.arrive,
        minutes: second.arrive - first.depart, margin });
    }
  } else if (from === to) {
    if (ready + cushion <= cutoff) list.push({ from, to, legs: [], ids: [], cost: 0, minutes: 0, margin: cutoff - ready });
  } else {
    for (const route of journeys(db, from, to, ready, cutoff)) {
      if (route.margin >= cushion) list.push({ ...route, from, to, minutes: route.end - route.start });
    }
  }
  return list.sort((a, b) => a.cost - b.cost || a.minutes - b.minutes || b.margin - a.margin);
}

export function diversion(db, network, run, day, leg) {
  const incident = outages(run).find(x => x.day === day && x.leg === leg);
  if (!incident) return null;
  const job = series[run.index];
  const original = stops(run.plan);
  const locked = original.slice(0, day);
  const broken = run.plan.rows[day].link;
  const cache = new Map();
  function offers(i) {
    if (cache.has(i)) return cache.get(i);
    const home = i === null;
    if (home !== (day === job.slots) || (!home && (!job.allowed.includes(i) || locked.includes(i)))) return [];
    if (!home && !network.ensemble(i, job.cushion)) return [];
    const to = home ? job.base : dates[i].venue;
    const cutoff = home ? returnBy : dates[i].curtain - loadIn;
    const all = replacementLinks(db, broken, incident, to, cutoff, job.cushion);
    cache.set(i, all);
    return all;
  }
  const remaining = day === job.slots ? [null] : job.allowed.filter(i => !locked.includes(i));
  function plan(order, pin = null) {
    if (!Array.isArray(order) || order.length < day || order.length > job.slots ||
        !locked.every((i, n) => i === order[n]) || new Set(order).size !== order.length ||
        order.some(i => !job.allowed.includes(i))) return null;
    const next = day === job.slots ? null : order[day];
    if (pin !== null && (!Number.isInteger(pin) || !offers(next)[pin])) return null;
    const options = new Map();
    function connection(from, to, cutoff, cushion, n) {
      if (n < day) return [run.plan.rows[n].link];
      if (n > day) return network.connection(from, to, cutoff, cushion);
      const key = to + '/' + cutoff;
      if (!options.has(key)) {
        const list = [];
        if (pin !== null) list.push(offers(next)[pin]);
        else for (const link of replacementLinks(db, broken, incident, to, cutoff, cushion)) insert(list, link);
        options.set(key, list);
      }
      return options.get(key);
    }
    const planner = routePlanner({ ensemble: network.ensemble, connection }, job);
    return {
      solve: () => planner.solve(order),
      suggest: (live, progress) => planner.suggest(order, live, progress),
    };
  }
  return { job, incident, original, locked, remaining, offers, plan };
}

export function repairedRun(db, source, incident, plan, pin = null) {
  const run = concertRun(db, source.index, plan);
  if (!run || !source.shows.every(g => run.record(g.taps))) return null;
  const baseline = source.code;
  const { day, leg } = incident;
  const original = stops(source.plan);
  const order = stops(plan);
  run.repair = { day, leg, pin, coach: incident.coach,
    changed: order.filter((i, n) => i !== original[n]).length,
    fare: plan.cost - source.plan.cost, minutes: plan.minutes - source.plan.minutes };
  run.imported = source.imported;
  const count = source.shows.length;
  Object.defineProperty(run, 'code', {
    get() {
      return 'FIX1' + JSON.stringify([baseline, day, leg, pin, order, plan.cost, plan.minutes,
        run.shows.slice(count).map(g => g.taps)]);
    },
  });
  return run;
}

export const repairLimit = 18000;
export function readRepair(db, network, input) {
  if (typeof input !== 'string' || input.length > repairLimit) return null;
  const code = input.trim();
  if (!code.startsWith('FIX1[')) return null;
  let data;
  try { data = JSON.parse(code.slice(4)); } catch { return null; }
  if (!Array.isArray(data) || data.length !== 8) return null;
  const [baseline, day, leg, pin, order, cost, minutes, taps] = data;
  const source = readSeries(db, network, baseline);
  if (!source || !Array.isArray(order) || order.length !== series[source.index].slots ||
      !Array.isArray(taps) || taps.length > order.length - source.shows.length) return null;
  const drill = diversion(db, network, source, day, leg);
  const candidates = drill?.plan(order, pin)?.solve();
  const plan = candidates?.feasible.find(p => p.cost === cost && p.minutes === minutes);
  if (!plan) return null;
  const run = repairedRun(db, source, drill.incident, plan, pin);
  return run && taps.every(t => run.record(t)) && run.code === code ? run : null;
}

// Inspect one loss at a time. The original concert order is preferred,
// even when a different line-up would produce a cheaper contingency.
export async function readiness(db, network, run, live, progress) {
  const events = outages(run);
  const results = [];
  const counts = { retained: 0, changed: 0, over: 0, stranded: 0 };
  let reserve = 0;
  for (const event of events) {
    if (!live()) return null;
    const drill = diversion(db, network, run, event.day, event.leg);
    const step = () => progress(results.length, events.length, event);
    step();
    const same = await drill.plan(drill.original).suggest(live, step);
    if (!same || !live()) return null;
    const all = same.cheapest || event.day === drill.job.slots
      ? same : await drill.plan(drill.locked).suggest(live, step);
    if (!all || !live()) return null;
    const status = same.cheapest ? 'retained' : all.cheapest ? 'changed' : all.frontier.length ? 'over' : 'stranded';
    const plan = all.cheapest;
    counts[status]++;
    if (plan) reserve = Math.max(reserve, plan.cost - run.plan.cost);
    results.push({ event, status, plan, frontier: all.frontier });
    await new Promise(resolve => setTimeout(resolve, 0));
  }
  if (!live()) return null;
  return { results, counts, reserve };
}
