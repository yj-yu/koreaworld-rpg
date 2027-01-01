// Coordinates in metres from the lip of the street stairs. The same runs
// drive the tread mesh, walking height, camera and fare boundary.
// Three full-width lanes fit behind the clear zone of the train bore.
export const PLATFORM_SPAN=9.4;
// Half the platform length. The end doors of the train, centred at 14.4 m,
// open onto it with room for the sliding screen beside them.
export const WALL=16.6;
// How far a person can walk from the centre of the platform and of the train.
export const WALK=WALL-.4, AISLE=15.85;
// The station box runs on past the end walls to where the bored tunnel starts.
export const BOX=18.4;
export function stationPath(depth,extra=0,plan) {
  const bottom = plan?.bottom ?? Math.max(12, Math.min(30, Number(depth) || 15))+extra;
  const flights = [];
  let z = 0, y = 0;
  function descend(rise) {
    const count = Math.max(1,Math.ceil(Math.abs(rise) / .17)), length = count * .30;
    flights.push({z, y, count, step:rise/count, length});
    z += length;
    y -= rise;
  }
  descend(2.55);
  z += 1.65;
  descend(2.55);
  const hall = z, gate = hall + (plan?.span ?? 10);
  z = gate+4+(plan?.extraLanding || 0);
  const landing = z, n = plan?.levelGate ? 0 : Math.max(1,Math.ceil(Math.abs(bottom - 5.1)/2.9));
  for (let i=0; i<n; ++i) {
    if (i) z += 1.6;
    descend((bottom - 5.1)/n);
  }
  const platform = z+2.64, edge = platform + PLATFORM_SPAN;
  function floor(at) {
    for (const f of flights) {
      if (at < f.z) return f.y;
      if (at < f.z + f.length) return f.y - (1+Math.floor((at - f.z)/.30))*f.step;
    }
    return -bottom;
  }
  const width = at => at >= platform + .32 ? WALK : at >= hall + .32 && at <= landing - .32 ? 4.15 : 1.32;
  return {datum:plan?.datum,approach:plan?.approach,levelGate:plan?.levelGate,bottom, flights, hall, gate, landing, platform, edge, floor, width};
}

export function entrancePoint(exit, pos) {
  const dx = pos.x - exit.x, dz = pos.z - exit.z, s = Math.sin(exit.yaw), c = Math.cos(exit.yaw);
  return {x:dx*c - dz*s, z:dx*s + dz*c + 2.6*exit.scale};
}

export function nearestStop(station, stations, links) {
  const line = station.lines[0];
  const ids = new Set((links[line] || []).filter(pair => pair.includes(station.id)).flat());
  let best, min = Infinity;
  for (const dest of stations) {
    if (dest === station || !station.lines.some(l => dest.lines.includes(l))) continue;
    const d = Math.hypot(station.x-dest.x, station.z-dest.z)
      + (ids.has(dest.id) ? 0 : dest.lines.includes(line) ? 1e6 : 2e6);
    if (d < min) { min = d; best = dest; }
  }
  return best;
}

// Tick the barrier only when crossing the reader. A declined card must
// leave the reader zone before another attempt, even when holding forward.
export function fareBarrier(charge) {
  let ticket = null, pending = false, armed = true, valid = true;
  return {
    get ticket() { return ticket; },
    get pending() { return pending; },
    get declined() { return !ticket && !armed && !pending; },
    step(z, next, gate) {
      if (next < gate - 1.1) armed = true;
      if (ticket || next < gate - .48 || next < z) return next;
      if (!pending && armed) {
        armed = false;
        pending = true;
        charge(() => valid).then(t => { if (valid && t) ticket = t; })
          .catch(() => { armed = false; }).finally(() => { pending = false; });
      }
      return Math.min(next, gate - .48);
    },
    cancel() { valid = false; }
  };
}

// Match the numbered street plates in props-ext/metro-entrances.js.
// Survey order is not exit order. Missing refs and lifts do not imply
// a number, and two physically distinct entrances can share a ref.
const regionalNumber=ref=>/^[1-9]\d?$/.test(ref) && +ref<=32 ? +ref : '?';
export const firstExitNumber=s=>s.regional ? regionalNumber(s.entries?.[0]?.[4]) : s.exits?.[0]?.[3] || 1;

export function regionalDoors(s) {
  return s.entries.map(([,x,z,a,ref],i)=>({
    s,x,z,yaw:a*Math.PI/180,scale:1,number:regionalNumber(ref),secondary:i>0
  }));
}

function mouthAt(station,x,z) {
  for(const e of station.entries) if(e[1]===x && e[2]===z) return e;
}

// Canopies around a walking player usually belong to the same station.
// Check that station first without retaining another map of all entrances.
export function regionalStreetDoor(stations,a,previous) {
  let s=previous, row=s && mouthAt(s,a.x,a.z);
  if(!row) for(const candidate of stations) {
    row=mouthAt(candidate,a.x,a.z);
    if(row) { s=candidate; break; }
  }
  if(row) return {...a,s,scale:1,number:regionalNumber(row[4])};
}

export function regionalStations(data, geo) {
  if (!geo) return [];
  const exits=new Map(geo.e.map(e=>[e[1]+','+e[2],e]));
  return data.stations.map(([name,city,lines,coords],i)=>{
    const entries=[];
    for (let j=0;j<coords.length;j+=2) {
      const e=exits.get(coords[j]+','+coords[j+1]);
      if (e && geo.s[e[0]][4]===city) entries.push(e);
    }
    if (!entries.length) return null;
    const [,x,z,yaw]=entries[0];
    const ids=lines.map(j=>data.lines[j][2].replace(' ','').replace('호선',''));
    return {id:city+i,_i:1000+i,regional:true,entries,city,name,labelName:name,
      lines:ids,x,z,exitX:x,exitZ:z,exitYaw:yaw*Math.PI/180,depth:15,gu:data.lines[lines[0]][1]};
  }).filter(Boolean);
}

export const roomFor=station=>'s'+station._i.toString(36);

// A line can have several services. Search over the stops a single train
// actually serves, minimizing transfers first and then stops travelled.
export function createRailNetwork(stations, services) {
  const byId = new Map(stations.map(s=>[s.id,s]));
  const graph = new Map(stations.map(s=>[s,[]]));
  for (const {line, stops} of services) {
    const path = stops.map(id=>byId.get(id));
    const loop = line==='6' ? stops.lastIndexOf(stops[0]) : -1;
    for (let i=1;i<path.length;i++) {
      const a=path[i-1], b=path[i];
      graph.get(a).push({line,service:stops,to:b});
      if (i>loop) graph.get(b).push({line,service:stops,to:a});
    }
  }
  function route(from,to,preferred) {
    if (from===to || !graph.has(from) || !graph.has(to)) return [];
    // Each frontier is one more train ride. Traverse each possible service
    // from its boarding stop, keeping the shortest path at that depth.
    let frontier=new Map([[from,{legs:[],distance:0}]]);
    const seen=new Set();
    while (frontier.size) {
      const next=new Map();
      for (const station of frontier.keys()) seen.add(station);
      for (const [station,prior] of frontier) {
        const choices=graph.get(station);
        const lines=new Set(choices.map(e=>e.service));
        for (const service of lines) {
          if (!prior.legs.length && preferred && choices.find(e=>e.service===service).line!==preferred) continue;
          const queue=[station], paths=new Map([[station,[station]]]);
          for (const current of queue) {
            for (const edge of graph.get(current)) {
              if (edge.service!==service || paths.has(edge.to)) continue;
              const stops=paths.get(current).concat(edge.to);
              paths.set(edge.to,stops);
              queue.push(edge.to);
              if (seen.has(edge.to)) continue;
              const total=prior.distance+stops.length-1;
              if (next.has(edge.to) && next.get(edge.to).distance<=total) continue;
              const leg={line:edge.line,from:station,to:edge.to,service,stops};
              next.set(edge.to,{legs:[...prior.legs,leg],distance:total});
            }
          }
        }
      }
      if (next.has(to)) return next.get(to).legs;
      frontier=next;
    }
    return [];
  }
  function nearby(s,preferred) {
    const edges=graph.get(s);
    const line=preferred || s.lines[0];
    const dist=e=>Math.hypot(s.x-e.to.x,s.z-e.to.z)+(e.line===line?0:1e6);
    const edge=edges.reduce((best,e)=>!best || dist(e)<dist(best)?e:best,null);
    return edge && {line:edge.line,from:s,to:edge.to,service:edge.service,stops:[s,edge.to]};
  }
  return {route,nearby,lines:s=>[...new Set(graph.get(s).map(e=>e.line))]};
}

// Intercity coaches have a window in every other metro doorway.
export const doorCenter=(x,coach=false)=>coach
  ? Math.max(-1,Math.min(1,Math.round(x/9.6)))*9.6
  : Math.round(x/4.8)*4.8;

// A passenger must move through a stopped, fully-open doorway. Merely
// standing on the yellow line, opening a menu or pressing F is insufficient.
export function platformStep(train,edge,x,z,dz,coach=false) {
  const through=train.canBoard && train.offset===0 && train.doors===1 && Math.abs(x-doorCenter(x,coach))<=.68;
  const next=Math.min(z+dz,edge+(through ? .14 : -.49));
  return {z:next,board:through && dz>0 && next>=edge+.14};
}
