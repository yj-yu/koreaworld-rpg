import { distance } from './dispatch.js';
import { counter, count, handoff, packRun, resumeRun, startRun, terminal } from './run.js';

// The mobile reading rooms stop at each desk on a fictional repeating
// timetable. A tick is a game minute. Crossing a long rural route never
// depends on hardware, the local clock, waiting in a menu or real hours.
export function timetable(route) {
  const span = Math.max(...route.stops.flatMap(a=>route.stops.map(b=>distance(a,b))));
  return route.stops.map(({x,z},at)=>{
    const code = (Math.imul(x,37) ^ Math.imul(z,101)) >>> 0;
    const period = at ? [8,12,15,20][code%4] : 1;
    const offset = Math.floor(code/4)%period;
    const travel = route.stops.map(stop=>Math.ceil(12*(distance({x,z},stop)/span)));
    return {period,offset,travel};
  });
}

export function service(table,from,at,time,books) {
  const ride = table[from].travel[at];
  const arrival = time+ride;
  const {period,offset} = table[at];
  const wait = (offset-arrival%period+period)%period;
  const handling = 1+books;
  const finish = arrival+wait+handling;
  return {ride,arrival,wait,handling,finish};
}

function leg(table,state,at,take,time,arrivals) {
  return {at,take,arrivals,...service(table,state.at,at,time,count(take|arrivals))};
}

export function nightLog(route,run,table=timetable(route)) {
  const state = resumeRun(route,run);
  if (!state || state.log.length && state.log[0][0]!==0) return null;
  let before = startRun(), time = 0, waiting = 0;
  const stops = [];
  for (const [at,take] of state.log) {
    const {arrivals} = counter(route,before,at);
    const stop = leg(table,before,at,take,time,arrivals);
    stops.push(stop);
    time = stop.finish;
    waiting += stop.wait;
    before = handoff(route,before,route.stops[at],at,take);
  }
  return { state,stops,time,waiting,done:terminal(route,state) };
}

function choices(route,table,state,time) {
  const options = [];
  if (terminal(route,state)) return options;
  for (let at=0;at<route.stops.length;at++) {
    if (!state.log.length && at!==0) continue;
    const {arrivals,waiting,free} = counter(route,state,at);
    const home = state.delivered===route.full && at===0;
    for (let take=waiting;;take=(take-1)&waiting) {
      if ((home || take || arrivals) && count(take)<=free) {
        options.push(leg(table,state,at,take,time,arrivals));
      }
      if (!take) break;
    }
  }
  return options.sort((a,b)=>a.finish-b.finish || a.at-b.at || a.take-b.take);
}

// The first service at or after arrival is monotone. Reaching an identical
// inventory and desk earlier therefore dominates for earliest finish, even
// when the later courier happens to spend fewer minutes on the platform.
// Group by books handled, so all predecessors have already been considered.
export function earliest(route,run,table=timetable(route)) {
  const origin = nightLog(route,run,table);
  if (!origin) return null;
  const layers = Array.from({length:route.orders.length*2+2},()=>new Map());
  function offer(state,time) {
    const done = terminal(route,state);
    const progress = done ? layers.length-1 : count(state.bag)+2*count(state.delivered);
    const key = state.at + '/' + state.bag + '/' + state.delivered;
    const old = layers[progress].get(key);
    if (!old || time < old.time) layers[progress].set(key,{state,time});
  }
  offer(origin.state,origin.time);
  for (const layer of layers) {
    for (const {state,time} of layer.values()) {
      if (terminal(route,state)) return nightLog(route,packRun(route,state),table);
      for (const {at,take,finish} of choices(route,table,state,time)) {
        const next = handoff(route,state,route.stops[at],at,take);
        offer(next,finish);
      }
    }
  }
  return null;
}

export function nightDesk(route,run) {
  const table = timetable(route);
  const start = nightLog(route,run,table);
  if (!start) return null;
  const target = earliest(route,packRun(route,startRun()),table).time;
  const stack = [start];
  const current = ()=>stack.at(-1);
  function options() {
    const {state,time} = current();
    return choices(route,table,state,time);
  }
  function move(at,take) {
    const state = current().state;
    if (!state.log.length && at!==0) return false;
    const next = handoff(route,state,route.stops[at],at,take);
    if (next.error) return false;
    stack.push(nightLog(route,packRun(route,next),table));
    return true;
  }
  return {
    table,target,options,move,
    inspect:()=>nightLog(route,packRun(route,current().state),table),
    hint:()=>{
      const state = current().state;
      if (terminal(route,state)) return null;
      const plan = earliest(route,packRun(route,state),table);
      return {next:plan.stops[state.log.length],time:plan.time};
    },
    undo:()=>stack.length>1 && !!stack.pop(),
    reset:()=>{ stack.length = 1; },
    plan:()=>current().done ? packRun(route,current().state) : null
  };
}
