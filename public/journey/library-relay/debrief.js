import { count, handoff, planner, resumeRun, startRun, terminal } from './run.js';
import { distance } from './dispatch.js';

// Reconstruct the actual manifest at each counter. The distance of a
// book starts at collection, ends at drop-off and excludes the trip home.
export function debrief(route, run) {
  const final = resumeRun(route,run);
  if (!final || !terminal(route,final)) return null;
  const solve = planner(route);
  const books = route.orders.map(({from,to})=>({
    direct:distance(route.stops[from],route.stops[to]),
    carried:0, pickup:null, arrival:null
  }));
  let state = startRun();
  let empty = 0, peak = 0, biggest = null, redundant = null;
  const frames = [];
  const baseline = solve(state);
  for (const [i,[at,take]] of final.log.entries()) {
    const before = state;
    state = handoff(route,before,route.stops[at],at,take);
    const drop = before.delivered ^ state.delivered;
    const length = state.metres-before.metres;
    peak = Math.max(peak,count(state.bag));
    if (!before.bag) empty += length;
    for (const [id,book] of books.entries()) {
      const bit = 1<<id;
      if (before.bag & bit) book.carried += length;
      if (take & bit) book.pickup = i;
      if (drop & bit) book.arrival = i;
    }
    const best = solve(before);
    const after = solve(state);
    // The change in optimal total isolates the cost of just this decision.
    const extra = length + after.metres - best.metres;
    // Compare shortest continuations on both sides of this decision. A
    // detour can save counter visits, so keep the signed difference.
    const visits = 1 + after.visits - best.visits;
    const frame = {
      at, take, drop, length, state, before, visits,
      extra:extra > 1e-6 ? extra : 0,
      alternative:best.move && { ...best.move }
    };
    if (frame.extra > (biggest?.extra ?? 0)) biggest = { index:i, extra:frame.extra };
    if (!frame.extra && visits > (redundant?.visits ?? 0)) redundant = { index:i, visits };
    frames.push(frame);
  }
  return { frames, books, empty, peak, biggest, redundant, minimum:baseline.metres, metres:final.metres };
}

// Reuse the original handoffs up to the chosen decision and compute the
// remaining circuit anew. This is a proposed next run, never a record.
export function revise(route, report, index) {
  if (!Number.isInteger(index) || !report.frames[index]) return null;
  const best = planner(route);
  let state = report.frames[index].before;
  while (!terminal(route,state)) {
    const {at,take} = best(state).move;
    state = handoff(route,state,route.stops[at],at,take);
  }
  return state;
}
