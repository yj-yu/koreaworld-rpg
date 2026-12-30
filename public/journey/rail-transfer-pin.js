// This is a navigation bookmark, never a journey log, reward or proof of
// travel. Store stable names instead of offsets into generated arrays.
import { atRailStation } from './rail-core.js';
import { planTransfer } from './rail-transfer-core.js';

export const KEY = 'koop:rail-itinerary:1';
const signature = route => route.legs.map(l=>[l.line.id,l.to.name]);

// In-session plans share live line and station objects. A different search
// preference can still yield exactly the same sequence of rides.
export function replanIndex(previous,index,route) {
  if (!previous || index>previous.legs.length || previous.start!==route.start || previous.legs.length!==route.legs.length) return 0;
  for (let i=0;i<route.legs.length;i++) {
    const a=previous.legs[i], b=route.legs[i];
    if (a.line!==b.line || a.to!==b.to) return 0;
  }
  return index;
}

export function nextTarget(route,index,position) {
  const target = i => i===0 ? route.start : route.legs[i-1]?.to;
  let stop = target(index);
  // Never credit the itinerary just because navigation was requested. A
  // failed teleport or an unrelated map visit must leave the same target.
  if (stop && atRailStation(stop,position)) {
    index++;
    stop = target(index);
  }
  return { index,stop };
}

export function savePlan(route,index,storage) {
  try {
    const store = storage || globalThis.sessionStorage;
    if (!route) store.removeItem(KEY);
    else store.setItem(KEY,JSON.stringify([route.start.name,route.end.name,route.fast,index,signature(route)]));
    return true;
  } catch { return false; }
}

export function readPlan(rail,storage) {
  try {
    const raw = (storage || globalThis.sessionStorage).getItem(KEY);
    if (!raw || raw.length>4096) return null;
    const [a,b,fast,index,path] = JSON.parse(raw);
    if (typeof fast!=='boolean' || !Number.isInteger(index) || index<0) return null;
    const from = rail.stations.find(s=>s.name===a), to = rail.stations.find(s=>s.name===b);
    if (!from || !to) return null;
    const route = planTransfer(rail,from,to,fast);
    if (!route || index>route.legs.length+1) return null;
    // Service changes can move a transfer. Restart at the origin rather
    // than silently treating a new interchange as already reached.
    return {route,index:JSON.stringify(path)===JSON.stringify(signature(route)) ? index : 0};
  } catch { return null; }
}
