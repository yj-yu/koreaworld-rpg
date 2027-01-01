import { distance } from './dispatch.js';
import { handoff, planner, counter, packRun, resumeRun, terminal } from './run.js';

// The rehearsal uses a copy of the confirmed prefix. No operation here
// moves the player, calls storage or awards a completed route.
export function rehearse(route, confirmed, previous) {
  const origin = resumeRun(route,packRun(route,confirmed));
  if (!origin || terminal(route,origin)) throw RangeError('No active route');
  const history = [origin];
  const byDistance = planner(route);
  const byVisits = planner(route,'visits');
  const current = () => history.at(-1);
  const copy = state => ({ ...state, log:state.log.map(pair=>pair.slice()) });
  const solvers = { distance:byDistance, visits:byVisits };

  function move(at,take) {
    const before = current();
    if ((!before.log.length && at !== 0) || !Number.isInteger(at) || !route.stops[at]) return false;
    const after = handoff(route,before,route.stops[at],at,take);
    if (after.error) return false;
    history.push(after);
    return true;
  }

  function restore(plan) {
    if (!plan) return false;
    const end = resumeRun(route,plan);
    if (!end || !terminal(route,end) || end.log[0][0] !== 0) return false;
    if (!origin.log.every(([at,take],i)=>end.log[i]?.[0] === at && end.log[i]?.[1] === take))
      return false;
    history.length = 1;
    for (const [at,take] of end.log.slice(origin.log.length)) move(at,take);
    return true;
  }
  restore(previous);

  function options() {
    const state = current();
    if (terminal(route,state)) return [];
    const choices = [];
    for (const [at,stop] of route.stops.entries()) {
      if (!state.log.length && at !== 0) continue;
      const { arrivals,waiting,free } = counter(route,state,at);
      const homeward = at === 0 && state.delivered === route.full;
      if (!homeward && !arrivals && (!waiting || free === 0)) continue;
      const legs = [];
      for (let take = waiting; ; take = (take-1) & waiting) {
        const next = handoff(route,state,stop,at,take);
        if (!next.error) {
          const tail = byDistance(next);
          legs.push({ take, projected:next.metres + tail.metres, visits:next.log.length + tail.visits });
        }
        if (!take) break;
      }
      if (!legs.length) continue;
      legs.sort((a,b)=>a.projected - b.projected || a.visits - b.visits);
      choices.push({ at, arrivals, waiting, free, legs, distance:distance(stop,route.stops[state.at]) });
    }
    return choices;
  }

  function fill(priority) {
    if (!Object.hasOwn(solvers,priority) || terminal(route,current())) return false;
    const solve = solvers[priority];
    while (!terminal(route,current())) {
      const { at,take } = solve(current()).move;
      if (!move(at,take)) return false;
    }
    return true;
  }

  function rewind(step) {
    if (!Number.isInteger(step) || step < 0 || step >= history.length) return false;
    history.length = step + 1;
    return true;
  }

  function summary() {
    const state = current();
    const tail = byDistance(state);
    const bound = byDistance(origin);
    return {
      state:copy(state),
      complete:terminal(route,state),
      steps:history.length-1,
      minimum:origin.metres + bound.metres,
      projected:state.metres + tail.metres,
      projectedVisits:state.log.length + tail.visits,
      fewestVisits:origin.log.length + byVisits(origin).visits
    };
  }

  function timeline() {
    return history.slice(1).map((after,i)=>{
      const before = history[i];
      const [at,take] = after.log.at(-1);
      const drop = after.delivered ^ before.delivered;
      const extra = after.metres + byDistance(after).metres - before.metres - byDistance(before).metres;
      return { at,take,drop,bag:after.bag,metres:after.metres-before.metres,extra:Math.max(0,extra) };
    });
  }

  return {
    move, options, summary, timeline, rewind, fill, restore,
    plan:()=>terminal(route,current()) ? packRun(route,current()) : null
  };
}
