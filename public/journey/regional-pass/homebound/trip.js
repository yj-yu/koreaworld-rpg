import {routes,departures,forecast} from './routes.js';
import {encounter} from './events.js';
import {wake,pause,ride,result} from './family.js';

export function begin(route,time) {
  if (!routes.includes(route) || !departures.includes(time)) return null;
  return {
    route, start:time, time, index:0, phase:'drive', snacks:1,
    mood:wake(time), stretch:0, rests:0, journal:[]
  };
}

export function options(state) {
  if (state.phase==='drive') {
    const pair = forecast(state.route,state.index,state.time);
    return Object.entries(pair).map(([id,leg])=>({
      ...leg,id,label:id==='local' ? ['국도','Local roads'] : ['고속도로','Expressway']
    }));
  }
  if (state.phase==='stop') return encounter(state).choices;
  return [];
}

export function choose(state,slot) {
  if (!Number.isInteger(slot)) return null;
  const choice = options(state)[slot];
  if (!choice) return null;
  const moving = state.phase==='drive';
  const next = moving ? ride(state,choice) : pause(state,choice);
  if (moving) {
    next.index++;
    next.phase = next.index===state.route.stages.length ? 'finish' : 'stop';
  } else next.phase = 'drive';
  next.journal = [...state.journal,{
    slot, label:choice.label, time:next.time, mood:next.mood,
    from:state.index, moving
  }];
  return next;
}

// Re-run the actual choices instead of trusting any stored times or points.
export function replay(record) {
  if (!Array.isArray(record?.path)) return null;
  const route = routes.find(r=>r.id===record.id);
  if (!route || record.path.length>2*route.stages.length-1) return null;
  let state = begin(route,record.start);
  for (const slot of record.path) {
    if (!state) return null;
    state = choose(state,slot);
  }
  return state;
}

export function record(state) {
  return {id:state.route.id,start:state.start,path:state.journal.map(step=>step.slot)};
}

export function best(route,history) {
  const trip = replay(history?.[route.id]);
  return trip?.route===route && trip.phase==='finish' ? trip : null;
}

export function remember(state,history) {
  if (state.phase!=='finish') return history;
  const old = best(state.route,history);
  if (old) {
    const difference = result(state).score-result(old).score;
    if (difference<0 || (!difference && old.time<=state.time)) return history;
  }
  const updated = {};
  for (const route of routes) {
    const prior = best(route,history);
    if (prior) updated[route.id] = record(prior);
  }
  updated[state.route.id] = record(state);
  return updated;
}
