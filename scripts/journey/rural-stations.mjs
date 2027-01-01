// These timetable stations are absent from the visitor bus hubs. Keep the
// reviewed stop positions separate from the train pins. An identical name
// is insufficient: a renamed, moved or previously unreviewed bay must wait.
// Rail timetable: data/transit/README.md. Bus stops: data/bus/README.md.
// Distances are straight lines on the game map, never a walking route.
const reviewed = [
  ['양동역',68543,16221,'경기 양평군',[[68469,16218],[68460,16308],[68478,16352]]],
  ['용문역',54416,9353,'경기 양평군',[[54346,9315]]],
  ['강촌역',57893,-26539,'강원 춘천시',[[57910,-26605],[57859,-26619]]],
];

export function stationTargets(places) {
  const result = new Map();
  for (const [name,x,z,area,bays] of reviewed) {
    const found = places.filter(p=>p[0]===name);
    if (found.length!==1 || found[0][1]!==x || found[0][2]!==z)
      throw Error('Review rural station position '+name);
    result.set(name,{target:[name,x,z,1,area],bays});
  }
  return result;
}

// Add a second destination choice for an already selected bus ride.
// Its direction, stop sequence, service mask and next stop stay unchanged.
export function stationChoices(data,stations) {
  const {targets,stops,lines,legs} = data;
  const additions = new Map();
  for (const [name,{target,bays}] of stations) {
    if (!targets.some(t=>t[4]===target[4]) || targets.some(t=>t[3]===1 && t[0]===name)) continue;
    for (const [x,z] of bays) {
      const gap = Math.hypot(target[1]-x,target[2]-z);
      if (gap>220) continue;
      stops.forEach(([n,u,v],i)=>{
        if (n===name && u===x && v===z) additions.set(i,{target,gap:Math.round(gap)});
      });
    }
  }
  if (!additions.size) return data;
  const expanded = [];
  for (const group of data.names) {
    const [,first,count] = group;
    group[1] = expanded.length;
    for (let i=first;i<first+count;i++) expanded.push(legs[i]);
    const accepted = new Map();
    for (let i=first;i<first+count;i++) {
      const [hub,out,line,a,b,next,,steps] = legs[i];
      const match = additions.get(out?b:a);
      if (!match || lines[line][2] || targets[hub][3]===1 || targets[hub][4]!==match.target[4]) continue;
      const {target,gap} = match;
      const village = stops[out?a:b];
      if (Math.hypot(village[1]-target[1],village[2]-target[2])<1000) continue;
      // Keep the original ordering and the cap of three line numbers.
      const key = target[0]+'/'+out;
      if (!accepted.has(key)) accepted.set(key,new Set());
      const seen = accepted.get(key);
      const no = lines[line][0];
      if (seen.has(no) || seen.size===3) continue;
      seen.add(no);
      let id = targets.indexOf(target);
      if (id<0) id = targets.push(target)-1;
      expanded.push([id,out,line,a,b,next,gap,steps]);
    }
    group[2] = expanded.length-group[1];
  }
  data.legs = expanded;
  return data;
}