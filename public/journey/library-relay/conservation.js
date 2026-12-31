import { counter, count, handoff, resumeRun, startRun, terminal } from './run.js';
import { distance } from './dispatch.js';

// In this fictional assignment a print must go directly to its reader.
// A bound volume has a protective sleeve good for one intermediate stop.
// The allowance is tied to the branch coordinates, never the locale.
export function prints(route) {
  const {x,z} = route.stops[0];
  let mask = 0;
  for (const {index} of route.orders)
    if ((index+x+z)%2 === 0) mask |= 1<<index;
  return mask;
}

// A second handoff at the same building does not spend a sleeve.
// Drop-offs at the destination happen before the new picks are packed.
function exposure(state, at, arrivals, urgent, take, direct) {
  const remaining = state.bag & ~arrivals;
  const moved = at !== state.at;
  const broken = moved ? remaining & urgent : 0;
  return {
    broken,
    urgent: (moved ? remaining : remaining & urgent) | (take & direct)
  };
}

export function condition(route, run) {
  const state = resumeRun(route,run);
  if (!state || state.log.length && state.log[0][0] !== 0) return null;
  const direct = prints(route);
  let before = startRun(), urgent = 0, damaged = 0;
  const first = new Map();
  for (const [i,[at,take]] of state.log.entries()) {
    const { arrivals } = counter(route,before,at);
    const leg = exposure(before,at,arrivals,urgent,take,direct);
    urgent = leg.urgent;
    for (const {index} of route.orders)
      if ((leg.broken & ~damaged) & (1<<index)) first.set(index,i);
    damaged |= leg.broken;
    before = handoff(route,before,route.stops[at],at,take);
  }
  return {
    state, direct, urgent, damaged, first,
    success:terminal(route,state) && !damaged
  };
}

export function betterPreserved(route, a, b) {
  const one = condition(route,a);
  const two = condition(route,b);
  if (!one?.success) return two?.success ? b : null;
  if (!two?.success) return a;
  const delta = one.state.metres - two.state.metres;
  if (Math.abs(delta)<1e-6) return one.state.log.length <= two.state.log.length ? a : b;
  return delta < 0 ? a : b;
}

// Two counters can have the same bag but different numbers of spent
// sleeves. Including urgent in the cache key keeps their choices separate.
export function conservationDesk(route) {
  const direct = prints(route);
  const memo = new Map();
  const n = route.orders.length;
  const done = { metres:0, visits:0, step:null };
  function options(state,urgent) {
    const list = [];
    if (terminal(route,state)) return list;
    for (const [at,stop] of route.stops.entries()) {
      if (!state.bag && !state.delivered && at !== 0) continue;
      const {arrivals,waiting,free} = counter(route,state,at);
      const back = state.delivered === route.full && at === 0;
      for (let take = waiting; ; take = (take-1)&waiting) {
        if ((take || arrivals || back) && count(take)<=free) {
          const change = exposure(state,at,arrivals,urgent,take,direct);
          const after = {
            at, bag:(state.bag & ~arrivals) | take, delivered:state.delivered | arrivals
          };
          const tail = change.broken ? null : best(after,change.urgent);
          list.push({
            at,take,arrivals,broken:change.broken,urgent:change.urgent,
            metres:tail ? distance(route.stops[state.at],stop)+tail.metres : Infinity,
            visits:tail ? tail.visits+1 : Infinity
          });
        }
        if (!take) break;
      }
    }
    return list;
  }
  function best(state,urgent) {
    if (terminal(route,state)) return done;
    const key = (((state.at<<n | state.bag)<<n | state.delivered)<<n) | urgent;
    if (memo.has(key)) return memo.get(key);
    let answer = null;
    for (const step of options(state,urgent)) {
      if (!Number.isFinite(step.metres)) continue;
      if (!answer || step.metres < answer.metres-1e-6 ||
          (Math.abs(step.metres-answer.metres)<1e-6 && step.visits<answer.visits)) {
        answer = {metres:step.metres,visits:step.visits,step};
      }
    }
    memo.set(key,answer);
    return answer;
  }
  function inspect(run) {
    const info = condition(route,run);
    if (!info) return null;
    if (info.damaged) return { ...info, choices:[], shortest:null };
    const choices = options(info.state,info.urgent);
    return { ...info, choices, shortest:best(info.state,info.urgent) };
  }
  function finish(run) {
    const info = condition(route,run);
    if (!info || info.damaged) return null;
    let { state,urgent } = info;
    while (!terminal(route,state)) {
      const next = best(state,urgent);
      if (!next) return null;
      const {at,take} = next.step;
      state = handoff(route,state,route.stops[at],at,take);
      urgent = next.step.urgent;
    }
    return state;
  }
  return { inspect,finish };
}
