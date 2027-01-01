import {
  streets, walkers, works, budget, validSide, validLane, inspectionSeconds, inspect,
} from './street-course.js';

const empty = new Set();
const known = (lane, reports, built, seen) => !lane.obstacle ||
  reports.has(lane.obstacle) || built.has(lane.obstacle) || seen.has(lane.obstacle);

export function plans(side, start, reports, built, from = 0, seen = empty) {
  if (!validSide(side) || !Number.isSafeInteger(start) || start < 0 || start > 86400 ||
    !Number.isInteger(from) || from < 0 || from > streets.length) return [];
  const routes = [];
  function visit(index, time, metres, waiting, checks, path) {
    if (index === streets.length) {
      routes.push({ path, arrival: time, metres, waiting, checks });
      return;
    }
    streets[index].forEach((lane, i) => {
      const check = known(lane, reports, built, seen) ? 0 : inspectionSeconds;
      const view = inspect(walkers[side], lane, time + check, built);
      if (view.open) visit(index + 1, view.arrival, metres + lane.metres,
        waiting + view.waiting, checks + check, path.concat(i));
    });
  }
  visit(from, start, 0, 0, 0, []);
  return routes.sort((a, b) => a.arrival - b.arrival || a.metres - b.metres || a.waiting - b.waiting);
}

export function alternatives(routes) {
  // A later arrival with a shorter walk or fewer waits can still help.
  const result = [];
  for (const next of routes) {
    if (result.some(p => p.arrival <= next.arrival && p.metres <= next.metres && p.waiting <= next.waiting)) continue;
    result.push(next);
  }
  return result;
}

export function cost(built) {
  let total = 0;
  for (const id of built) {
    if (!Object.hasOwn(works, id)) return Infinity;
    total += works[id].cost;
  }
  return total;
}

export function compare(start, reports, built) {
  if (cost(built) > budget || [...built].some(id => !reports.has(id))) return null;
  return walkers.map((_, side) => {
    const before = plans(side, start, reports, empty)[0];
    const after = plans(side, start, reports, built)[0];
    return { before, after, saving: before.arrival - after.arrival };
  });
}

// Consider every affordable combination of reported sites. Prioritise
// the smallest individual saving, then the total across all three trips.
export function design(start, reports) {
  const ids = Object.keys(works).filter(id => reports.has(id));
  const before = walkers.map((_, i) => plans(i, start, reports, empty)[0].arrival);
  let best;
  function search(from, chosen, left) {
    const savings = before.map((time, i) => time - plans(i, start, reports, chosen)[0].arrival);
    const min = Math.min(...savings);
    const total = savings.reduce((a, b) => a + b, 0);
    if (!best || min > best.min || (min === best.min && (total > best.total ||
        (total === best.total && left > best.left)))) {
      best = { chosen: new Set(chosen), left, min, total, savings };
    }
    for (let i = from; i < ids.length; i++) {
      const id = ids[i];
      if (works[id].cost > left) continue;
      chosen.add(id);
      search(i + 1, chosen, left - works[id].cost);
      chosen.delete(id);
    }
  }
  search(0, new Set(), budget);
  return best;
}

export function neighbourhood() {
  const reports = new Set();
  const complete = new Map();
  const built = new Set();
  let trip = null;
  function snapshot() {
    if (!trip) return null;
    const { side, start, time, log, seen, path } = trip;
    const options = (streets[path.length] || []).map(lane => {
      if (!known(lane, reports, built, seen)) return null;
      return inspect(walkers[side], lane, time, built);
    });
    return { side, start, time, steps: path.length, path: path.slice(), log: log.map(e => ({ ...e })), options,
      metres: log.reduce((m, e) => m + (e.metres || 0), 0), complete: path.length === streets.length };
  }
  function current(i) {
    return trip && validLane(i) && streets[trip.path.length]?.[i];
  }
  function suggestions() {
    return trip ? alternatives(plans(trip.side, trip.time, reports, built, trip.path.length, trip.seen)) : [];
  }
  return {
    snapshot, suggestions,
    get reports() { return new Set(reports); },
    get built() { return new Set(built); },
    get complete() { return new Map([...complete].map(([i, entry]) => [i, { ...entry }])); },
    start(side, time = 0) {
      if (!validSide(side) || !Number.isInteger(time) || time < 0 || time > 3599) return false;
      trip = { side, start: time, time, log: [], seen: new Set(), path: [] };
      return true;
    },
    leave() { trip = null; },
    look(i) {
      const lane = current(i);
      if (!lane || known(lane, reports, built, trip.seen)) return false;
      trip.seen.add(lane.obstacle);
      trip.log.push({ kind: 'check', index: trip.path.length, i, seconds: inspectionSeconds });
      trip.time += inspectionSeconds;
      return true;
    },
    report(i) {
      const lane = current(i);
      if (!lane || !trip.seen.has(lane.obstacle) || reports.has(lane.obstacle)) return false;
      reports.add(lane.obstacle);
      return true;
    },
    move(i) {
      const lane = current(i);
      if (!lane || !known(lane, reports, built, trip.seen)) return false;
      const { side, time, start, log, path } = trip;
      const view = inspect(walkers[side], lane, time, built);
      if (!view.open) return false;
      log.push({ kind: 'walk', index: path.length, i, metres: lane.metres,
        seconds: view.arrival - time, waiting: view.waiting });
      trip.time = view.arrival;
      path.push(i);
      if (path.length === streets.length) {
        const last = snapshot();
        complete.set(side, { duration: last.time - start, metres: last.metres });
      }
      return true;
    },
    change(next) {
      if (trip || complete.size !== walkers.length || !(next instanceof Set) ||
          cost(next) > budget || [...next].some(id => !reports.has(id))) return false;
      const copy = [...next];
      built.clear();
      for (const id of copy) built.add(id);
      return true;
    },
  };
}
