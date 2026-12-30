import { nextRun, previousRun, patterns } from './service.js';

export const CHANGE = 8;
export const walkMinutes = meters => Math.max(1, Math.ceil(meters / 65));

// Index boarding calls (alighting calls for arrival deadlines), never individual runs.
export function prepare(directory, tables, inbound = false) {
  const shift = inbound ? 3 : 0;
  const n = directory.stops.length;
  const paths = Array.from({ length: n }, () => []);
  for (const [a, b, meters] of directory.walks) {
    if (!paths[a] || !paths[b] || !Number.isInteger(meters) || meters < 0 || meters > 750) throw Error('Bad interchange');
    paths[a].push([b, meters]);
    paths[b].push([a, meters]);
  }
  const offset = new Uint32Array(n + 1);
  const { visit, rowAt, rows } = patterns(tables);
  visit(shift, stop => offset[stop + 1]++);
  for (let i = 1; i <= n; i++) offset[i] += offset[i - 1];
  const cursor = offset.slice(), entries = new Uint32Array(offset[n] * 2);
  visit(shift, (stop, id, pos) => {
    const j = cursor[stop]++ * 2;
    entries[j] = id;
    entries[j + 1] = pos;
  });
  return { n, paths, offset, entries, visit, rowAt, rows, rail: directory.modes[1].base };
}

export function ride(row, j, p, start, mode) {
  const { base, calls, flags } = row;
  return { mode, line: row.line, from: base + calls[j], to: base + calls[p],
    depart: start + calls[j + 2], arrive: start + calls[p + 1],
    estimated: !!(flags & 1), departureEstimated: !!(flags & 2) || (j > 0 && !!(flags & 1)),
    calls: (p - j) / 3 };
}

// The forward search keeps only the earliest arrival per stop. That is
// sufficient for finding connections, but can leave a passenger waiting
// hours at an interchange. Work back over just the selected platforms,
// preserving the arrival deadline and the certainty of each departure.
function laterRide({ offset, entries, rowAt }, weekday, leg, deadline) {
  let best = leg;
  for (let k = offset[leg.from] * 2; k < offset[leg.from + 1] * 2; k += 2) {
    const row = rowAt(entries[k]), j = entries[k + 1], { calls, flags } = row;
    if (!leg.estimated && (flags & 1)) continue;
    if (!leg.departureEstimated && ((flags & 2) || (j > 0 && (flags & 1)))) continue;
    const earliest = best.depart + 1 - calls[j + 2];
    for (let p = j + 3; p < calls.length; p += 3) {
      if (earliest + calls[p + 1] > deadline) break;
      if (row.base + calls[p] !== leg.to) continue;
      const start = previousRun(row, weekday, earliest, deadline - calls[p + 1]);
      if (start !== -Infinity) best = ride(row, j, p, start, leg.mode);
      break; // A later visit on the same vehicle can only tighten the deadline.
    }
  }
  return best;
}

function tighten(graph, weekday, legs, arrive) {
  if (legs.length === 1) return legs;
  const revised = legs.slice();
  let deadline = arrive;
  for (let i = legs.length - 1; i >= 0; i--) {
    const leg = legs[i];
    if (leg.mode === 'walk') {
      deadline -= leg.arrive - leg.depart;
      continue;
    }
    revised[i] = laterRide(graph, weekday, leg, deadline);
    deadline = revised[i].depart - CHANGE;
  }
  // Do not shift idle time between interchanges without saving travel
  // time. Keep the original onward service wherever it is still feasible.
  if (revised[0] === legs[0]) return legs;
  for (let i = 1; i < legs.length; i++) {
    const at = revised[i - 1].arrive, leg = legs[i];
    if (leg.mode === 'walk') {
      revised[i] = { ...leg, depart: at, arrive: at + (leg.arrive - leg.depart) };
    } else if (at + CHANGE <= leg.depart) {
      revised[i] = leg;
    }
  }
  return revised;
}

function unpack(at, graph, weekday) {
  const arrive = at.time, legs = [];
  let walking = 0;
  while (at.parent) {
    legs.push(at.leg);
    walking += at.leg.meters || 0;
    at = at.parent;
  }
  legs.reverse();
  const trip = tighten(graph, weekday, legs, arrive);
  return { arrive: trip.at(-1).arrive, depart: trip[0].depart, walking,
    transfers: trip.filter(x => x.mode !== 'walk').length - 1, legs: trip };
}

// One round per vehicle. Allow eight minutes plus walking for changes.
export function search(graph, query) {
  return scan(graph, query);
}

// Search nearby destinations together, including platforms with footpaths.
// In a shared scan a traveller can walk onto one target to reach another.
// A trip that walks to its OWN target and then loops back is not valid for
// that target. Recheck only those trips with the normal single-stop rule.
// Process the pairs in priority order, counting retries in the same budget.
export function searchBatch(graph, query, pairs, budget) {
  const groups = new Map(), trips = new Map();
  for (const pair of pairs) {
    if (!groups.has(pair.from)) groups.set(pair.from, new Set());
    groups.get(pair.from).add(pair.to);
  }
  const batches = new Map();
  for (const pair of pairs) {
    const { from, to } = pair;
    let batch = batches.get(from);
    if (!batch) {
      if (!budget) continue;
      const ids = groups.get(from);
      if (ids.size === 1) {
        trips.set(pair, search(graph, { ...query, from, to })[0]);
        budget--;
        continue;
      }
      const targets = new Uint8Array(graph.n);
      for (const id of ids) targets[id] = 1;
      batch = scan(graph, { ...query, from, to }, targets, ids.size);
      batches.set(from, batch);
      budget--;
    }
    let trip = batch.get(to);
    if (trip?.legs.some(leg => leg.mode === 'walk' && leg.to === to)) {
      if (!budget) continue;
      trip = search(graph, { ...query, from, to })[0];
      budget--;
    }
    trips.set(pair, trip);
  }
  return trips;
}

function scan(graph, { from, to, weekday, minute, mode = 'any', transfers = 2, maxWalk = 750 }, targets, targetCount) {
  const { n, offset, entries, paths, rowAt, rail } = graph;
  for (const [value, max] of [[from, n - 1], [to, n - 1], [weekday, 6], [minute, 1439], [transfers, 3], [maxWalk, 750]]) {
    if (!Number.isInteger(value) || value < 0 || value > max) throw RangeError('Invalid journey');
  }
  if (!['any', 'rail', 'coach'].includes(mode)) throw RangeError('Invalid mode');
  if (from === to) return [];
  const limit = minute + 1440;
  // For multiple targets, use an extra cutoff slot. Until all targets
  // have been reached, a later arrival can still improve another one.
  const winners = targets && new Map();
  const cutoff = targets ? n : to;
  const best = new Float64Array(targets ? n + 1 : n).fill(Infinity), results = [];
  // A stop reached on foot cannot dominate a vehicle arrival that permits a new walk.
  const board = best.slice();
  let front = new Map([[from, { id: from, time: minute }]]);
  board[from] = best[from] = minute;
  for (let round = 0; round <= transfers && front.size; round++) {
    const landed = new Map();
    for (const [id, at] of front) {
      const kind = id >= rail ? 'rail' : 'coach';
      if (mode !== 'any' && kind !== mode) continue;
      const ready = at.time + (round ? CHANGE : 0);
      if (ready >= best[cutoff]) continue;
      for (let k = offset[id] * 2; k < offset[id + 1] * 2; k += 2) {
        const row = rowAt(entries[k]), j = entries[k + 1], { calls, base } = row;
        // With no more changes possible only the first downstream visit
        // to the destination matters. Scan before consulting service days
        // so unrelated lines never need a departure lookup or a label.
        let first = j + 3;
        if (round === transfers) {
          if (targets) {
            while (first < calls.length && !targets[base + calls[first]]) first += 3;
          } else {
            while (first < calls.length && base + calls[first] !== to) first += 3;
          }
          if (first === calls.length) continue;
        }
        const start = nextRun(row, weekday, ready - calls[j + 2], limit - calls[first + 1]);
        const depart = start + calls[j + 2];
        if (depart >= best[cutoff] || depart > limit) continue;
        for (let p = first; p < calls.length; p += 3) {
          const dest = base + calls[p], time = start + calls[p + 1];
          if (time > limit || time >= best[cutoff]) break;
          if (time >= best[dest] || (targets && round === transfers && !targets[dest])) continue;
          best[dest] = time;
          const leg = ride(row, j, p, start, kind);
          landed.set(dest, { time, id: dest, parent: at, leg });
        }
      }
    }
    if (targets) {
      for (const [id, label] of landed) if (targets[id]) winners.set(id, label);
      if (winners.size === targetCount) {
        let latest = 0;
        for (const label of winners.values()) latest = Math.max(latest, label.time);
        best[cutoff] = latest;
      }
    } else if (landed.has(to)) results.push(unpack(landed.get(to), graph, weekday));
    if (round === transfers) break;
    front = new Map();
    for (const [id, at] of landed) {
      if (at.time >= board[id]) continue;
      board[id] = at.time;
      front.set(id, at);
    }
    if (!maxWalk || mode !== 'any') continue;
    for (const [id, at] of landed) {
      if (at.time >= best[cutoff]) continue;
      for (const [dest, meters] of paths[id]) {
        if (dest === cutoff || meters > maxWalk) continue;
        const time = at.time + walkMinutes(meters);
        if (time >= board[dest]) continue;
        board[dest] = time;
        const leg = { mode: 'walk', from: id, to: dest, depart: at.time, arrive: time, meters, estimated: true };
        front.set(dest, { id: dest, time, parent: at, leg });
      }
    }
  }
  if (targets) {
    for (const [id, label] of winners) winners.set(id, unpack(label, graph, weekday));
    return winners;
  }
  return results.reverse();
}
