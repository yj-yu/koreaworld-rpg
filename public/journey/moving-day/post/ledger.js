import { households } from '../households.js';
import { mail } from './routes.js';
import { returns } from './returns.js';

export const routes = [...mail,...returns];
export const residents = new Map(households.map(h=>[h.id,h]));
const bySender = new Map(routes.map(r=>[r.sender,r]));
export const deliveryKey = 'koop.moving-day.post.v1';
export const bagLimit = 3;

export function parcel(route, count) {
  const stage = route.stages[count];
  const previous = route.stages[count-1];
  const hand = residents.get(previous ? previous.to : route.sender);
  return {
    count, done:!stage,
    from:residents.get(route.sender),
    hand, target:stage ? residents.get(stage.to) : null,
    item:previous?.item ?? route.package,
    previous, stage
  };
}

// Replay an append-only record of handovers. Nothing else, including map
// pin selections, unlocks the next leg. Cancelling a pickup is possible
// without losing deliveries already made.
function fresh() {
  return {bag:[],delivered:{},log:[]};
}

function handover(state,command) {
  if (!command || !bySender.has(command.id)) return null;
  const {id,kind,code} = command;
  const route = bySender.get(id);
  const count = state.delivered[id] ?? 0;
  const p = parcel(route,count);
  if (p.done) return null;
  const carried = state.bag.includes(id);
  const bag = state.bag.filter(k=>k!==id);
  const delivered = {...state.delivered};
  if (kind === 'take') {
    if (carried || bag.length >= bagLimit || code !== p.hand.district) return null;
    bag.push(id);
  } else if (kind === 'give') {
    if (!carried || code !== p.target.district) return null;
    delivered[id] = count+1;
  } else if (kind === 'leave') {
    if (!carried || code !== p.hand.district) return null;
  } else return null;
  return {bag,delivered,log:[...state.log,{kind,id,code}]};
}

// Rebuild the shortest valid history from delivered counts and the bag.
// This bounds the size even after repeated changes of mind at pickup.
export function canonical(state) {
  const log = [];
  for (const route of routes) {
    const id = route.sender;
    for (let i=0;i<(state.delivered[id] ?? 0);i++) {
      const {hand,target} = parcel(route,i);
      log.push({kind:'take',id,code:hand.district},{kind:'give',id,code:target.district});
    }
  }
  for (const id of state.bag) {
    const {hand} = parcel(bySender.get(id),state.delivered[id]??0);
    log.push({kind:'take',id,code:hand.district});
  }
  return log;
}

export function restorePost(raw) {
  let state = fresh();
  if (raw == null) return state;
  const data = JSON.parse(raw);
  if (data?.version!==1 || !Array.isArray(data.log) || data.log.length>64) return null;
  for (const command of data.log) {
    state = handover(state,command);
    if (!state) return null;
  }
  return state;
}

export function delivery(read,write,canStart,canPersist=()=>true) {
  let last;
  let state;
  let problem = '';
  try {
    last = read(deliveryKey);
    state = restorePost(last);
    if (!state) problem = 'format';
  } catch {
    problem = 'unavailable';
  }
  state ??= fresh();
  function save() {
    if (problem || !canPersist()) return;
    try {
      if (read(deliveryKey)!==last) {
        problem = 'changed';
        return;
      }
      const next = JSON.stringify({version:1,log:canonical(state)});
      write(deliveryKey,next);
      last = next;
    } catch {
      problem = 'unavailable';
    }
  }
  function describe(id) {
    const route = bySender.get(id);
    if (!route) return null;
    const found = parcel(route,state.delivered[id]??0);
    const carried = state.bag.includes(id);
    const available = canStart(households.indexOf(found.from));
    return {
      ...found,id,carried,route,available,
      location:carried && available ? found.target : found.hand
    };
  }
  function act(kind,id,code) {
    const item = describe(id);
    // An older save may have a pickup but no matching local job.
    // Only the original pickup point can take the parcel back.
    if (!item || (!item.available && kind!=='leave')) return false;
    const next = handover(state,{kind,id,code});
    if (!next) return false;
    state = next;
    save();
    return true;
  }
  return {
    describe,act,
    list:()=>routes.map(r=>describe(r.sender)),
    get bag(){return [...state.bag];},
    get problem(){return problem;},
    get count(){return Object.values(state.delivered).reduce((a,b)=>a+b,0);}
  };
}

export function district(options, house) {
  const d = options.districts?.find(a=>String(a.code)===house.district);
  if (!d || ![d.tx,d.tz].every(Number.isFinite)) return null;
  const {x,z} = options.position ?? {};
  const metres = [x,z].every(Number.isFinite) ? Math.round(Math.hypot(x-d.tx,z-d.tz)) : null;
  return {x:d.tx,z:d.tz,metres};
}

// A small travelling-salesperson problem for the player's current bag.
// Only the first delivery of a district is needed to put all its packages
// in the suggested order. Distances are straight lines, never road routes.
export function itinerary(options,items) {
  const origin = options.position;
  if (![origin?.x,origin?.z].every(Number.isFinite)) return null;
  const stops = [];
  for (const item of items.filter(i=>i.carried)) {
    const destination = item.location ?? item.target;
    const point = district(options,destination);
    if (!point) return null;
    const stop = stops.find(s=>s.house.district===destination.district);
    if (stop) stop.ids.push(item.id);
    else stops.push({...point,house:destination,ids:[item.id]});
  }
  if (!stops.length || stops.length>bagLimit) return null;
  let best = null;
  function search(pos,remaining,order,distance) {
    if (best && distance>=best.distance) return;
    if (!remaining.length) {
      best = {order,distance};
      return;
    }
    for (const stop of remaining) {
      const leg = Math.hypot(stop.x-pos.x,stop.z-pos.z);
      search(stop,remaining.filter(s=>s!==stop),
        [...order,{...stop,leg:Math.round(leg)}],distance+leg);
    }
  }
  search(origin,stops,[],0);
  return {...best,distance:Math.round(best.distance)};
}
