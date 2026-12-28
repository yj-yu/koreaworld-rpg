// A route is a sequence of rides between shared station objects in the
// existing journey network. Passing a station does not constitute a visit.
// No proximity edges, timetable lookups, persistent graph or station matrix.
import { RAIL_DATA } from './rail-data.js';

// Compute one source tree on request. A ride may reach any later or earlier
// station on its line for the difference of the two cumulative run times.
// Positive costs and the transfer penalty make repeated rides on one line
// dominated by staying aboard. Ties keep the stable station and line order.
export function routesFrom(rail,start,fast=false,times=RAIL_DATA) {
  const { stations } = rail, n = stations.length;
  if (!start || stations[start.i]!==start) return null;
  const rides = new Uint16Array(n).fill(65535);
  const seconds = new Float64Array(n).fill(Infinity);
  const parent = new Int32Array(n).fill(-1);
  const used = new Uint8Array(n), line = new Array(n);
  const better = fast ?
    (r,s,i)=>s<seconds[i] || s===seconds[i] && r<rides[i] :
    (r,s,i)=>r<rides[i] || r===rides[i] && s<seconds[i];
  rides[start.i] = 0;
  seconds[start.i] = 0;
  for (;;) {
    // At 219 stations a linear scan keeps the working set small. No heap
    // nodes or arrays of neighbouring stations are created during the walk.
    let u = -1;
    for (let i=0;i<n;i++) {
      if (used[i] || seconds[i]===Infinity) continue;
      if (u<0 || better(rides[i],seconds[i],u)) u=i;
    }
    if (u<0) break;
    used[u] = 1;
    const base = seconds[u]+(u===start.i ? times.access : times.transfer);
    for (const l of stations[u].lines) {
      const from = l.st.indexOf(stations[u]);
      for (let j=0;j<l.st.length;j++) {
        const v = l.st[j].i;
        if (used[v]) continue;
        const arrival = base+Math.abs(l.seconds[from]-l.seconds[j]);
        if (better(rides[u]+1,arrival,v)) {
          seconds[v] = arrival;
          rides[v] = rides[u]+1;
          parent[v] = u;
          line[v] = l;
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

export function planTransfer(rail,start,end,fast=false,times=RAIL_DATA) {
  return routesFrom(rail,start,fast,times)?.(end) ?? null;
}

// Keep minutes consistent with the journey card. Round only the displayed
// total, not the individual runs before adding access and changes.
export function duration(seconds,english=false) {
  const minutes = Math.max(1,Math.round(seconds/60));
  const h = Math.floor(minutes/60), m = minutes%60;
  return [h && h+(english?' h':'시간'),m && m+(english?' min':'분')].filter(Boolean).join(' ');
}
