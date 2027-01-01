import { checkAbort } from '../abort.js';
import { directory, findLocal } from './local-search.js';
import { read } from '../lookup.js';
import { sameStop, transferSlot, visitChanges } from './local-rides.js';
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
        // Alternative platforms must match by name to count as a shared stop.
        if (sameStop(other.stop, stop)) {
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

// A full list can still lack a day served on both legs. Restrict the
// extra bay search to services that could fill one of those gaps.
function uncovered(pairs, left, right) {
  let mask = 0;
  for (let day = 0; day < 3; day++) {
    if (!pairs.some(p => p.days[day]) && left.some(r => r.counts[day]) &&
        right.some(r => r.counts[day])) mask |= 1 << day;
  }
  return mask;
}

function serves(ride, mask) {
  return (mask & 1 && ride.counts[0]) || (mask & 2 && ride.counts[1]) || (mask & 4 && ride.counts[2]);
}

// The middle pin scopes both searches. A traveller walks between the two
// stops, not via the pin. Common service days do not imply a timed connection.
export async function findTransfer(a, b, c, context, planner) {
  checkAbort(context.signal);
  const start = copyStop(a), via = copyStop(b), end = copyStop(c);
  const direct = separation(start, end), pairs = [];
  const { signal } = context;
  if (!planner) {
    const data = await read(directory, signal, 24576);
    checkAbort(signal);
    planner = transferPlanner(data, start, end);
  }
  const { first, next } = planner(via);
  // No walkable pair on the second leg means that even shared tiles
  // cannot supply a ride. Save the request budget for later candidates.
  if (!first.files.length || !next.files.length) return { pairs, partial: first.partial || next.partial };
  next.routes = new Map();
  next.selected = [];
  next.end = end;
  first.selected = [];
  first.next = next;
  const left = await findLocal(start, via, context, first);
  checkAbort(signal);
  if (!left.rides.length) return { pairs, partial: left.partial };

  // Release the first leg's route tables before waiting for more data.
  // If every tile was shared, try the nearest stops before any expansion.
  let incoming;
  if (next.files.length) {
    incoming = changeStops(first.selected, left.rides, true);
    first.selected.length = 0;
  }
  const right = await findLocal(via, end, context, next);
  checkAbort(signal);
  if (!right.rides.length) return { pairs, partial: left.partial || right.partial };

  let partial = combine(left.rides, right.rides, direct, pairs) || left.partial || right.partial;
  // One successful connection says nothing about the other lines or
  // their service days. Search the bounded set of alternate bays even
  // when the nearest calls already supplied a weekday connection.
  const missing = pairs.length === LIMIT ? uncovered(pairs, left.rides, right.rides) : 0;
  const expand = (pairs.length < LIMIT || missing) && left.rides.length * right.rides.length > pairs.length;
  if (expand || pairs.some(pair => pair.gap)) {
    incoming ??= changeStops(first.selected, left.rides, true);
    const outgoing = changeStops(next.selected, right.rides, false);
    // A full list of line pairs can still miss a shorter walk when a
    // seventh interchange on the same service was outside the search cap.
    if (incoming.partial || outgoing.partial) partial = true;
    let improved = false;
    for (const pair of pairs) {
      if (pair.gap && shortenWalk(pair, incoming.extras, outgoing.extras)) improved = true;
    }
    if (improved) pairs.sort(compare);
    if (expand && (incoming.extras.length || outgoing.extras.length)) {
      const a = alternatives(left.rides, incoming.extras, true);
      const b = alternatives(right.rides, outgoing.extras, false);
      // Give nearest pairs priority, but never truncate the only
      // connection for a service day at the boundary of the two lists.
      const extra = [];
      partial = combine(a, b, direct, extra, pairs, missing) || partial;
      for (const candidate of extra) {
        if (pairs.length === LIMIT) {
          partial = true;
          const slot = transferSlot(pairs, candidate, LIMIT);
          if (slot === LIMIT) continue;
          pairs.splice(slot, 1);
        }
        pairs.push(candidate);
      }
      if (extra.length) pairs.sort(compare);
    }
  }
  return { pairs, partial };
}

function combine(left, right, direct, pairs, existing, missing = 0) {
  // Recycle displaced pairs across up to 84 × 84 stop combinations.
  // Different service days must remain distinct even on the same lines.
  let partial = false, pair;
  const sameChoice = p => p.first.no === pair.first.no && p.second.no === pair.second.no &&
    p.days[0] === pair.days[0] && p.days[1] === pair.days[1] && p.days[2] === pair.days[2];
  const worse = p => compare(pair, p) < 0;
  for (const first of left) for (const second of right) {
    if (first.no === second.no) continue;
    if (missing && (!serves(first, missing) || !serves(second, missing))) continue;
    if (Math.abs(first.to[3] - second.from[3]) > 200 || Math.abs(first.to[4] - second.from[4]) > 200) continue;
    const gap = separation(first.to, second.from);
    if (existing && !gap && first.to[0] !== second.from[0]) continue;
    if (gap > 200 || first.start + gap + second.end >= direct) continue;
    pair ??= { first, second, gap, days: [false, false, false] };
    const days = pair.days;
    for (let i = 0; i < 3; i++) days[i] = first.counts[i] > 0 && second.counts[i] > 0;
    if (!days[0] && !days[1] && !days[2]) continue;
    pair.first = first;
    pair.second = second;
    pair.gap = gap;
    if (existing?.some(sameChoice)) continue;
    const index = pairs.findIndex(sameChoice);
    let spare;
    if (index >= 0) {
      if (!worse(pairs[index])) continue;
      spare = pairs.splice(index, 1)[0];
    }
    let at = pairs.length;
    if (at && worse(pairs[at - 1])) at = pairs.findIndex(worse);
    if (pairs.length === LIMIT) {
      partial = true;
      const slot = transferSlot(pairs, pair, at);
      if (slot === LIMIT) continue;
      spare = slot === LIMIT - 1 ? pairs.pop() : pairs.splice(slot, 1)[0];
      if (slot < at) at--;
    }
    pairs.splice(at, 0, pair);
    pair = spare;
  }
  return partial;
}
