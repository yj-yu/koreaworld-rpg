import { incident } from './incidents.js';
import { initial, journeys } from '../transfer/routing.js';

export const turnaround = 20;
export const boarding = 20;

// Every spare seat has an identity independent of the bus that eventually
// works that trip. A rider may have to transfer to a later run of that bus.
function replacement(day, route, slot) {
  return {
    index: day.base.links.length + route.index * 10 + slot,
    from: route.from, to: route.to, duration: route.duration,
    line: route.code, departures: [route.slots[slot]], access: boarding,
    seat: true, run: route.index + '.' + slot
  };
}

// Compile possible journeys once per rider against the union of dispatch
// windows. Dispatching a bus activates an edge. A step-free rider still
// needs the selected vehicle for each of those edges to be low-floor.
export function exercise(level, hold) {
  const day = incident(level);
  const edges = day.routes.flatMap(route => route.slots.map((_, i) => replacement(day, route, i)));
  const links = [...day.retained, ...edges];
  const outgoing = day.base.stops.map((_, i) => links.filter(e => e.from === i));
  const paths = day.riders.map(rider => {
    const board = { ...day.base, riders: [rider], links, outgoing };
    const options = journeys(initial(board, hold));
    return options.map(({ state, end }) => {
      const { legs } = state.plans[0];
      return {
        end, legs,
        runs: legs.filter(l => l.edge.run).map(l => l.edge.run),
        seats: legs.filter(l => l.edge.seat).map(l => l.key)
      };
    }).sort((a, b) => a.runs.length - b.runs.length || a.end - b.end);
  });
  return { ...day, hold, paths, edges };
}

export function vehicleRuns(runs, bus) {
  return runs.filter(run => run.bus === bus).sort((a, b) => a.depart - b.depart);
}

// Check both neighbours of a newly inserted run. The player may plan
// the last shuttle first and later add an earlier departure.
export function schedule(context, runs, bus) {
  const depot = context.fleet[bus];
  let stop = depot.stop, ready = depot.ready;
  return vehicleRuns(runs, bus).map(run => {
    const relocation = stop === run.route.from ? 0 : context.reposition;
    const earliest = ready + relocation;
    stop = run.route.to;
    ready = run.arrive + turnaround;
    return { run, earliest, relocation, margin: run.depart - earliest };
  });
}

export function dispatch(context, runs, key) {
  if (typeof key !== 'string' || !/^[0-9]\.[0-9]\.[0-9]$/.test(key)) return { error: 'unknown' };
  const [id, slot, bus] = key.split('.').map(Number);
  const route = context.routes[id];
  if (!route || route.slots[slot] == null || !context.fleet[bus]) return { error: 'unknown' };
  if (runs.length >= context.limit) return { error: 'limit' };
  const code = id + '.' + slot;
  if (runs.some(r => r.code === code)) return { error: 'duplicate' };
  const depart = route.slots[slot];
  const run = { key, code, route, slot, bus, depart, arrive: depart + route.duration };
  const next = [...runs, run];
  const timeline = schedule(context, next, bus);
  const conflict = timeline.find(item => item.margin < 0);
  if (conflict) return { error: 'overlap', conflict };
  return { runs: next, run, timeline };
}
