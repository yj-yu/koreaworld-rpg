// A route is a sequence of rides between shared station objects in the
// existing journey network. Passing a station does not constitute a visit.
// No proximity edges, timetable lookups, persistent graph or station matrix.
import { RAIL_DATA } from './rail-data.js';

// Compute one source tree on request. A ride may reach any later or earlier
// station on its line for the difference of the two cumulative run times.
// Positive costs and the transfer penalty make repeated rides on one line
// dominated by staying aboard. Ties keep the stable station and line order.
function search(rail,start,fast,times,target) {
  const { stations } = rail, n = stations.length;
  if (!start || stations[start.i]!==start) return null;
  const rides = n<256 ? new Uint8Array(n).fill(255) : new Uint16Array(n).fill(65535);
  const seconds = new Float64Array(n).fill(Infinity);
  const parent = n<=32768 ? new Int16Array(n).fill(-1) : new Int32Array(n).fill(-1);
  // First half: pending interchanges. Second half: settled stations.
  // Both sets fit in 56 bytes for 219 stations.
  const words = Math.ceil(n/32), flags = new Uint32Array(words*2);
  const line = new Array(n);
  const better = fast ?
    (r,s,i)=>s<seconds[i] || s===seconds[i] && r<rides[i] :
    (r,s,i)=>r<rides[i] || r===rides[i] && s<seconds[i];
  rides[start.i] = 0;
  seconds[start.i] = 0;
  flags[start.i >>> 5] = 1 << (start.i & 31);
  for (;;) {
    // Iterate only the frontier, low bits first to preserve station order
    // on equal costs (saved itineraries depend on the exact transfer).
    let u = -1;
    for (let word=0;word<words;word++) {
      for (let bits=flags[word];bits;bits&=bits-1) {
        const i = word*32 + 31 - Math.clz32(bits & -bits);
        if (u<0 || better(rides[i],seconds[i],u)) u=i;
      }
    }
    if (u<0) break;
    const count = rides[u]+1;
    const base = seconds[u]+(u===start.i ? times.access : times.transfer);
    // Every remaining stop needs at least one more ride. Once the best
    // pending interchange loses even before travelling, none can improve
    // the destination. Keep searching on equal times with fewer rides.
    if (target>=0 && !better(count,base,target)) break;
    flags[u >>> 5] &= ~(1 << (u & 31));
    flags[words+(u >>> 5)] |= 1 << (u & 31);
    for (const l of stations[u].lines) {
      if (l===line[u]) continue;
      // When minimising changes, the last possible ride must go straight
      // to the endpoint. Compare every such service, including expresses.
      if (!fast && target>=0 && count===rides[target]) {
        const j = l.st.indexOf(stations[target]);
        if (j<0) continue;
        const from = l.st.indexOf(stations[u]);
        const arrival = base+Math.abs(l.seconds[from]-l.seconds[j]);
        if (arrival<seconds[target]) {
          seconds[target] = arrival;
          parent[target] = u;
          line[target] = l;
        }
        continue;
      }
      const departure = l.seconds[l.st.indexOf(stations[u])];
      for (let j=0;j<l.st.length;j++) {
        const v = l.st[j].i;
        const word = v >>> 5, bit = 1 << (v & 31);
        if (flags[words+word] & bit) continue;
        const arrival = base+Math.abs(departure-l.seconds[j]);
        if (better(count,arrival,v)) {
          if (v!==target && stations[v].lines.length>1) flags[word] |= bit;
          seconds[v] = arrival;
          rides[v] = count;
          parent[v] = u;
          line[v] = l;
          if (v===target && !fast) break;
        }
      }
    }
  }
  return function to(end) {
    if (!end || stations[end.i]!==end || parent[end.i]<0) return null;
    const legs = [];
    for (let v=end.i;v!==start.i;v=parent[v]) {
      const l = line[v], from = stations[parent[v]], to = stations[v];
      const a = l.st.indexOf(from), b = l.st.indexOf(to);
      const step = b>a ? 1 : -1;
      legs.push({from,to,line:l,a,b,step,next:l.st[a+step],
        seconds:Math.abs(l.seconds[a]-l.seconds[b])});
    }
    return {start,end,fast,legs:legs.reverse(),seconds:seconds[end.i],
      access:times.access,transfer:times.transfer};
  };
}

export function routesFrom(rail,start,fast=false,times=RAIL_DATA) {
  return search(rail,start,fast,times,-1);
}

export function planTransfer(rail,start,end,fast=false,times=RAIL_DATA) {
  if (!end || start===end || rail.stations[end.i]!==end) return null;
  return search(rail,start,fast,times,end.i)?.(end) ?? null;
}

// Build an explicit via-station itinerary without charging the second leg's
// access walk twice. The resulting route remains a normal playable route.
export function planViaTransfer(rail,start,via,end,fast=false,times=RAIL_DATA) {
  if (!via || via===start || via===end) return null;
  const first=planTransfer(rail,start,via,fast,times), second=planTransfer(rail,via,end,fast,times);
  if (!first || !second) return null;
  return {
    ...second,
    start,
    end,
    via,
    fast,
    legs:[...first.legs,...second.legs],
    seconds:first.seconds+Math.max(0,second.seconds-second.access),
    access:first.access,
    transfer:second.transfer,
  };
}

// Keep minutes consistent with the journey card. Round only the displayed
// total, not the individual runs before adding access and changes.
export function duration(seconds,english=false) {
  const minutes = Math.max(1,Math.round(seconds/60));
  const h = Math.floor(minutes/60), m = minutes%60;
  return [h && h+(english?' h':'시간'),m && m+(english?' min':'분')].filter(Boolean).join(' ');
}
