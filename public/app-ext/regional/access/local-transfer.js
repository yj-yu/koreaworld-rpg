import { directory, findLocal } from './local-search.js';
import { read } from '../lookup.js';
import { visitChanges } from './local-rides.js';
import { planTiles } from './local-cells.js';
import { copyStop, separation } from './plan.js';

// One flat list with at most six additional stops per selected service.
function changeStops(selected, rides, direct, incoming) {
  const extras = [];
  let partial = false;
  for (let i = 0; i < selected.length; i++) {
    const ride = rides[i], begin = extras.length, limit = begin + 6;
    visitChanges(selected[i], ride, direct, incoming, (stop, distance, hops) => {
      let at = begin;
      while (at < extras.length && extras[at].distance <= distance) {
        const other = extras[at];
        if (other.stop[3] === stop[3] && other.stop[4] === stop[4]) {
          if (hops < other.hops) { other.stop = stop; other.hops = hops; }
          return;
        }
        at++;
      }
      if (extras.length === limit) partial = true;
      if (at === limit) return;
      for (let j = Math.min(extras.length, limit - 1); j > at; j--) extras[j] = extras[j - 1];
      extras[at] = { ride, stop, distance, hops };
    });
  }
  return { extras, partial };
}

function alternatives(rides, extras, incoming) {
  if (!extras.length) return rides;
  const all = rides.slice();
  for (const { ride, stop, distance, hops } of extras) {
    all.push(incoming
      ? { ...ride, to: stop, end: distance, access: ride.start + distance, hops }
      : { ...ride, from: stop, start: distance, access: distance + ride.end, hops });
  }
  return all;
}

const LIMIT = 12;
const walk = p => p.first.start + p.gap + p.second.end;
const estimates = p => Number(!!p.first.estimate) + Number(!!p.second.estimate);
const hops = p => p.first.hops + p.second.hops;
const compare = (p, q) => walk(p) - walk(q) || estimates(p) - estimates(q) || hops(p) - hops(q);

// Combining weekdays of two variants could suggest a Sunday ride at a
// stop only served on weekdays. Keep different operating days separate.
function sameChoice(p, q) {
  return p.first.no === q.first.no && p.second.no === q.second.no &&
    p.days.every((day, i) => day === q.days[i]);
}

// Revisit displayed services with a walk between kerbs. The boarding and
// final stops stay fixed. Keep the nearest pair unless the lines share a stop
// without increasing the number of stops ridden. No new route or day mask
// is inferred. The original call and at most six alternatives per leg
// bound the comparison to 49 checks per displayed pair.
function sharedKerb(pair, incoming, outgoing) {
  const { first, second } = pair;
  const left = incoming.filter(call => call.ride === first);
  const right = outgoing.filter(call => call.ride === second);
  if (!left.length && !right.length) return;
  left.unshift({ stop: first.to, distance: first.end, hops: first.hops });
  right.unshift({ stop: second.from, distance: second.start, hops: second.hops });
  let best = hops(pair), a, b;
  for (const x of left) for (const y of right) {
    const count = x.hops + y.hops;
    if (count > best || (a && count === best)) continue;
    if (x.stop[3] !== y.stop[3] || x.stop[4] !== y.stop[4] || x.stop[0] !== y.stop[0]) continue;
    best = count;
    a = x;
    b = y;
  }
  if (!a) return;
  pair.first = { ...first, to: a.stop, end: a.distance, access: first.start + a.distance, hops: a.hops };
  pair.second = { ...second, from: b.stop, start: b.distance, access: b.distance + second.end, hops: b.hops };
  pair.gap = 0;
  return true;
}

// The middle pin scopes both searches. A traveller walks between the two
// stops, not via the pin. Common service days do not imply a timed connection.
export async function findTransfer(a, b, c, context) {
  context.signal.throwIfAborted();
  const start = copyStop(a), via = copyStop(b), end = copyStop(c);
  const direct = separation(start, end), pairs = [];
  const { signal } = context;
  const grid = await read(directory, signal, 24576);
  signal.throwIfAborted();
  const next = { ...planTiles(grid, via, end), routes: new Map(), selected: [], end };
  const first = { ...planTiles(grid, start, via), selected: [], next };
  const left = await findLocal(start, via, context, first);
  signal.throwIfAborted();
  if (!left.rides.length) return { pairs, partial: left.partial };

  // Release the first leg's route tables before waiting for more data.
  // If every tile was shared, try the nearest stops before any expansion.
  let incoming;
  if (next.files.length) {
    incoming = changeStops(first.selected, left.rides, separation(start, via), true);
    first.selected.length = 0;
  }
  const right = await findLocal(via, end, context, next);
  signal.throwIfAborted();
  if (!right.rides.length) return { pairs, partial: left.partial || right.partial };

  let partial = combine(left.rides, right.rides, direct, pairs) || left.partial || right.partial;
  if (!pairs.length) {
    incoming ??= changeStops(first.selected, left.rides, separation(start, via), true);
    const outgoing = changeStops(next.selected, right.rides, separation(via, end), false);
    if (incoming.extras.length || outgoing.extras.length) {
      const a = alternatives(left.rides, incoming.extras, true);
      const b = alternatives(right.rides, outgoing.extras, false);
      partial = combine(a, b, direct, pairs) || incoming.partial || outgoing.partial || partial;
    }
  } else if (walk(pairs[0]) > 0) {
    let outgoing, improved = false;
    for (const pair of pairs) {
      if (!pair.gap) continue;
      incoming ??= changeStops(first.selected, left.rides, separation(start, via), true);
      outgoing ??= changeStops(next.selected, right.rides, separation(via, end), false);
      if (sharedKerb(pair, incoming.extras, outgoing.extras)) improved = true;
    }
    if (improved) pairs.sort(compare);
  }
  return { pairs, partial };
}

function combine(left, right, direct, pairs) {
  let partial = false;
  for (const first of left) for (const second of right) {
    if (first.no === second.no) continue;
    if (Math.abs(first.to[3] - second.from[3]) > 200 || Math.abs(first.to[4] - second.from[4]) > 200) continue;
    const gap = separation(first.to, second.from);
    if (gap > 200 || first.start + gap + second.end >= direct) continue;
    const days = first.counts.map((count, i) => count > 0 && second.counts[i] > 0);
    if (!days.some(Boolean)) continue;
    const pair = { first, second, gap, days };
    const index = pairs.findIndex(p => sameChoice(p, pair));
    if (index >= 0) {
      if (compare(pair, pairs[index]) >= 0) continue;
      pairs.splice(index, 1);
    }
    const at = pairs.findIndex(p => compare(pair, p) < 0);
    pairs.splice(at < 0 ? pairs.length : at, 0, pair);
    if (pairs.length > LIMIT) {
      pairs.pop();
      partial = true;
    }
  }
  return partial;
}
