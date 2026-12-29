import { directory, findLocal } from './local-search.js';
import { read } from '../lookup.js';
import { visitChanges } from './local-rides.js';
import { transferPlanner } from './local-cells.js';
import { copyStop, separation } from './plan.js';

// One flat list with at most six additional stops per selected service.
function changeStops(selected, rides, incoming) {
  const extras = [];
  let partial = false;
  for (let i = 0; i < selected.length; i++) {
    const ride = rides[i], begin = extras.length, limit = begin + 6;
    visitChanges(selected[i], ride, incoming, (stop, distance, hops) => {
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
// final stops stay fixed. Prefer a shorter walk between the lines
// without increasing the number of stops ridden. No new route or day mask
// is inferred. The original call and at most six alternatives per leg
// bound the comparison to 49 checks per displayed pair.
function shortenWalk(pair, incoming, outgoing) {
  const { first, second } = pair;
  // changeStops groups calls by service. Iterate the two runs directly,
  // including each original stop once without copying the runs per pair.
  let left = 0, right = 0;
  while (left < incoming.length && incoming[left].ride !== first) left++;
  while (right < outgoing.length && outgoing[right].ride !== second) right++;
  const limit = hops(pair);
  let gap = pair.gap, best = limit, a, b;
  for (let i = left - 1; i < incoming.length; i++) {
    const x = i < left ? null : incoming[i];
    if (x && x.ride !== first) break;
    const from = x ? x.stop : first.to;
    for (let j = x ? right - 1 : right; j < outgoing.length; j++) {
      const y = j < right ? null : outgoing[j];
      if (y && y.ride !== second) break;
      const to = y ? y.stop : second.from;
      const count = (x || first).hops + (y || second).hops;
      if (count > limit || Math.abs(from[3] - to[3]) > gap || Math.abs(from[4] - to[4]) > gap) continue;
      const distance = separation(from, to);
      if (distance > gap || (distance === gap && (!(a || b) || count >= best))) continue;
      // Coincident map coordinates alone cannot establish a shared stop.
      if (!distance && from[0] !== to[0]) continue;
      gap = distance;
      best = count;
      a = x;
      b = y;
    }
  }
  if (!a && !b) return;
  if (a) pair.first = { ...first, to: a.stop, end: a.distance, access: first.start + a.distance, hops: a.hops };
  if (b) pair.second = { ...second, from: b.stop, start: b.distance, access: b.distance + second.end, hops: b.hops };
  pair.gap = gap;
  return true;
}

// The middle pin scopes both searches. A traveller walks between the two
// stops, not via the pin. Common service days do not imply a timed connection.
export async function findTransfer(a, b, c, context, planner) {
  context.signal.throwIfAborted();
  const start = copyStop(a), via = copyStop(b), end = copyStop(c);
  const direct = separation(start, end), pairs = [];
  const { signal } = context;
  if (!planner) {
    const data = await read(directory, signal, 24576);
    signal.throwIfAborted();
    planner = transferPlanner(data, start, end);
  }
  const { first, next } = planner(via);
  // No walkable pair on the second leg means that even shared tiles
  // cannot supply a ride. Save the request budget for later candidates.
  if (!first.files.length || !next.files.length) return { pairs, partial: first.partial || next.partial };
  // On a dated journey, filter each leg before the twelve-service
  // shortlist so an inactive line cannot displace a valid transfer.
  first.serviceDay = next.serviceDay = context.serviceDay;
  next.routes = new Map();
  next.selected = [];
  next.end = end;
  first.selected = [];
  first.next = next;
  const left = await findLocal(start, via, context, first);
  signal.throwIfAborted();
  if (!left.rides.length) return { pairs, partial: left.partial };

  // Release the first leg's route tables before waiting for more data.
  // If every tile was shared, try the nearest stops before any expansion.
  let incoming;
  if (next.files.length) {
    incoming = changeStops(first.selected, left.rides, true);
    first.selected.length = 0;
  }
  const right = await findLocal(via, end, context, next);
  signal.throwIfAborted();
  if (!right.rides.length) return { pairs, partial: left.partial || right.partial };

  let partial = combine(left.rides, right.rides, direct, pairs) || left.partial || right.partial;
  // One successful connection says nothing about the other lines or
  // their service days. Search the bounded set of alternate bays even
  // when the nearest calls already supplied a weekday connection.
  const expand = pairs.length < LIMIT && left.rides.length * right.rides.length > pairs.length;
  if (expand || pairs.some(pair => pair.gap)) {
    incoming ??= changeStops(first.selected, left.rides, true);
    const outgoing = changeStops(next.selected, right.rides, false);
    let improved = false;
    for (const pair of pairs) {
      if (pair.gap && shortenWalk(pair, incoming.extras, outgoing.extras)) improved = true;
    }
    if (improved) pairs.sort(compare);
    if (expand && (incoming.extras.length || outgoing.extras.length)) {
      const a = alternatives(left.rides, incoming.extras, true);
      const b = alternatives(right.rides, outgoing.extras, false);
      // Existing choices keep their hop budget. Only fill empty slots
      // with distinct line and calendar combinations.
      const extra = [];
      partial = combine(a, b, direct, extra, pairs) || incoming.partial || outgoing.partial || partial;
      if (extra.length > LIMIT - pairs.length) partial = true;
      pairs.push(...extra.slice(0, LIMIT - pairs.length));
      if (extra.length) pairs.sort(compare);
    }
  }
  return { pairs, partial };
}

function combine(left, right, direct, pairs, existing) {
  let partial = false;
  for (const first of left) for (const second of right) {
    if (first.no === second.no) continue;
    if (Math.abs(first.to[3] - second.from[3]) > 200 || Math.abs(first.to[4] - second.from[4]) > 200) continue;
    const gap = separation(first.to, second.from);
    if (existing && !gap && first.to[0] !== second.from[0]) continue;
    if (gap > 200 || first.start + gap + second.end >= direct) continue;
    const days = first.counts.map((count, i) => count > 0 && second.counts[i] > 0);
    if (!days.some(Boolean)) continue;
    const pair = { first, second, gap, days };
    if (existing?.some(p => sameChoice(p, pair))) continue;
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
