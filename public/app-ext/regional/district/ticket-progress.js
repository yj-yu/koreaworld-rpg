import { routes } from './ticket-routes.js';

export const stations = Object.freeze([...new Set(routes.map(route=>route.station))]);

const radius = 45;
const label = s=>typeof s==='string' && s.length<=96 && !!s.trim() && !/[<>\p{Cc}\p{Cf}]/u.test(s);
const distance = (a,b)=>Math.hypot(a[1]-b[1],a[2]-b[2]);

function pin(row) {
  if (!Array.isArray(row)) return null;
  const [name,x,z] = row;
  if (!label(name) || !Number.isSafeInteger(x) || !Number.isSafeInteger(z) ||
      x < -250000 || x > 440000 || z < -190000 || z > 515000) return null;
  return [name,x,z];
}

// Snapshot only the chosen stops, never the whole district pack or its indices.
function snapshot(trip) {
  if (!stations.includes(trip?.station?.[0])) return null;
  const {area,town,line,returnLine,next} = trip;
  if (![area,town,line,returnLine,next].every(label)) return null;
  const station = pin(trip.station), board = pin(trip.board), village = pin(trip.village);
  const returnBoard = pin(trip.returnBoard), back = pin(trip.back);
  if (!station || !board || !village || !returnBoard || !back) return null;
  // The directory bounds the walk to a rail hub at 220 m. Consecutive
  // check-in circles must not overlap, even at their outermost edge.
  if (distance(station,board)>220 || distance(station,back)>220 ||
      distance(station,village)<=2*radius || distance(village,back)<=2*radius) return null;
  return {station,board,village,returnBoard,back,area,town,line,returnLine,next};
}

export function readBook(raw) {
  const earned = [];
  if (Array.isArray(raw?.earned)) {
    for (const station of raw.earned) {
      if (stations.includes(station) && !earned.includes(station)) earned.push(station);
      if (earned.length===stations.length) break;
    }
  }
  const step = raw?.active?.step;
  const trip = step==='village' || step==='return' ? snapshot(raw.active.trip) : null;
  const active = trip && !earned.includes(trip.station[0]) ? {trip,step} : null;
  // Older saves have no run ID. Keep those trips playable.
  const run = raw?.active?.run;
  if (active && Number.isSafeInteger(run) && run>0) active.run = run;
  return {active,earned};
}

function near(player,pin) {
  return Number.isFinite(player?.x) && Number.isFinite(player?.z) &&
    Math.hypot(player.x-pin[1],player.z-pin[2])<=radius;
}

// A new selection in the directory cannot redirect a journey already in progress.
export function progress(raw,selection,player,action) {
  return advanceBook(readBook(raw),selection,player,action);
}

// The guide has already validated this snapshot to check for stale controls.
// Keep its original state available if the storage write fails.
export function advanceBook(current,selection,player,action) {
  const book = {active:current.active,earned:current.earned};
  const result = status=>({book,status});
  if (action==='start') {
    if (book.active) return result('busy');
    const trip = snapshot(selection);
    if (!trip) return result('invalid');
    if (book.earned.includes(trip.station[0])) return result('owned');
    if (!near(player,trip.station)) return result('far');
    // Restarting the very same route must invalidate controls in other tabs.
    // Keep 52 random bits so even the largest run plus one is a safe integer.
    const [high,low] = crypto.getRandomValues(new Uint32Array(2));
    const run = (high & 0xfffff)*2**32 + low + 1;
    book.active = {trip,step:'village',run};
    return result('started');
  }
  if (!book.active) return result('invalid');
  if (action==='cancel') {
    book.active = null;
    return result('cancelled');
  }
  if (action!=='visit') return result('invalid');
  const {step,trip} = book.active;
  if (step==='village') {
    if (!near(player,trip.village)) return result('far');
    book.active = {...book.active,step:'return'};
    return result('visited');
  }
  if (!near(player,trip.back)) return result('far');
  book.earned = [...book.earned,trip.station[0]];
  book.active = null;
  return result('earned');
}