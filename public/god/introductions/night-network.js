import { fingerprint } from './city-chain.js';
import { platformBoard } from './platform-hall.js';

// Stop at the next playable interchange. A line name alone is not
// enough: each arc has to occur in order on a single directed run.
export function nightRoutes(network,hubs) {
  const byId = new Map(hubs.map(h => [h.station.id,h]));
  const arcs = new Map(hubs.map(h => [h.station.id,new Map()]));
  for (const { line,order } of network.runs) {
    for (let i = 0; i < order.length-1; i++) {
      const from = order[i];
      if (!arcs.has(from)) continue;
      for (let j = i+1; j < order.length && j-i <= 12; j++) {
        const to = order[j];
        if (to === from) break;
        if (!arcs.has(to)) continue;
        const stops = order.slice(i,j+1);
        if (new Set(stops).size === stops.length) {
          const id = [line,...stops].join('/');
          arcs.get(from).set(id,{ from,to,line,stops });
        }
        break;
      }
    }
  }
  const routes = [];
  for (const links of arcs.values()) for (const first of links.values()) {
    for (const second of arcs.get(first.to).values()) {
      if (first.line === second.line || second.to === first.from) continue;
      if (second.stops.slice(1).some(id => first.stops.includes(id))) continue;
      const stations = [first.from,first.to,second.to].map(id => byId.get(id));
      const legs = [first,second];
      routes.push({ stations,legs,stamp:fingerprint(legs) });
    }
  }
  return routes;
}

function platform(hub,line,other,seed) {
  if (line != null) return hub.platforms.findIndex(p => p.line === line);
  const choices = hub.platforms.map((_,i) => i).filter(i => i !== other);
  return choices[seed%choices.length];
}

function makeStop(graph,trip,i,variant) {
  const hub = trip.stations[i];
  const seed = fingerprint([trip.stamp,i,variant]);
  const original = platformBoard(graph,hub,0,seed%4);
  if (!original) return null;
  const inbound = trip.legs[i-1], outbound = trip.legs[i];
  const target = outbound ? platform(hub,outbound.line,null,seed) : null;
  const from = platform(hub,inbound?.line,target,seed);
  const to = target ?? platform(hub,null,from,seed);
  if (from < 0 || to < 0 || from === to) return null;
  const origin = inbound?.stops.at(-2) ?? hub.platforms[from].incoming[0];
  const dest = outbound?.stops[1] ?? hub.platforms[to].outgoing[0];
  const ready = 3+(seed%3);
  const relay = { from,to,origin,dest,ready,due:ready+3+(seed>>4&1),
    familiar:[],stepFree:variant === 2 };
  // Pack arrivals into a short interchange window so helping the
  // through passenger can delay the three local connections.
  const local = original.jobs.slice(0,3).map((job,k) => {
    const arrival = (seed>>(k*3+5)&3)+k;
    return { ...job,ready:arrival,due:arrival+4+(seed>>(k*2+16)&3) };
  });
  return { ...original,jobs:[relay,...local] };
}

// A different team works each desk. Select only known directed contacts
// for the optional relief escort. A citizen must not be present at two
// stations at the same time, even as an off-duty helper.
function arrangeCast(graph,boards,seed) {
  const used = new Set();
  function take(preferred,condition = () => true) {
    let id = preferred;
    if (!graph.people[id] || used.has(id) || !condition(id)) {
      const ids = graph.people.map(p => p.id).filter(n => !used.has(n) && condition(n));
      if (!ids.length) return null;
      id = ids[(seed+used.size)%ids.length];
    }
    used.add(id);
    return id;
  }
  const through = take(boards[0].jobs[1].rider);
  if (through == null) return false;
  for (const board of boards) {
    board.volunteers = board.volunteers.map(id => take(id));
    if (board.volunteers.includes(null)) return false;
    board.jobs[0].rider = through;
    const available = id => graph.links[id]?.filter(e =>
      e.to !== id && graph.people[e.to] && !used.has(e.to)) ?? [];
    const known = take(board.jobs[1].rider,id => available(id).length > 0);
    if (known == null) return false;
    board.jobs[1].rider = known;
    board.helper = take(available(known)[0].to);
    for (const job of board.jobs.slice(2)) {
      job.rider = take(job.rider);
      if (job.rider == null) return false;
    }
    for (const job of board.jobs) {
      job.familiar = [];
      [...board.volunteers,board.helper].forEach((id,g) => {
        if (graph.links[job.rider]?.some(e => e.to === id)) job.familiar.push(g);
      });
    }
  }
  return true;
}

export function nightTrip(graph,route,variant) {
  if (!route || ![0,1,2].includes(variant)) return null;
  const boards = route.stations.map((_,i) => makeStop(graph,route,i,variant));
  if (boards.includes(null) || !arrangeCast(graph,boards,route.stamp)) return null;
  let offset = 0;
  for (const [i,board] of boards.entries()) {
    board.offset = offset;
    if (i < 2) {
      const ride = (route.legs[i].stops.length-1)*3;
      offset += board.jobs[0].due+ride-boards[i+1].jobs[0].ready;
    }
  }
  const stamp = fingerprint([graph.rosterKey,route.stamp,variant,
    boards.map(b => [b.hall,b.starts,b.offset,b.volunteers,b.helper,b.jobs])]);
  return { boards,route,variant,stamp,delay:[1,4,2][variant] };
}
