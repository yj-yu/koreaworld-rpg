const integer = (n,min,max)=>Number.isSafeInteger(n) && min<=n && n<=max;
const label = s=>typeof s==='string' && s.length<=96 && !!s.trim() && !/[<>\p{Cc}\p{Cf}]/u.test(s);
const pin = ([name,x,z])=>label(name) && integer(x,-250000,440000) && integer(z,-190000,515000);
const fail = ()=>{ throw Error('Invalid rural bus directory'); };

function spans(groups,values) {
  let offset = 0;
  for (const [name,from,count] of groups) {
    if (!label(name) || from!==offset || !integer(count,1,values.length-offset)) fail();
    offset += count;
  }
  if (!offset || offset!==values.length) fail();
}

export function validate(data,area,town) {
  if (data?.v!==1 || data.area!==area) {
    if (globalThis.dispatchEvent) globalThis.dispatchEvent(new Event('koop:skew'));
    fail();
  }
  const {towns,names,targets,lines,stops,legs} = data;
  if (![towns,names,targets,lines,stops,legs].every(Array.isArray)) fail();
  spans(towns,names);
  spans(names,legs);
  if (!towns.some(t=>t[0]===town) || !stops.every(pin)) fail();
  for (const h of targets) if (!pin(h) || !integer(h[3],0,2) || !label(h[4])) fail();
  for (const [no,days,flags] of lines) {
    if (!label(no) || !integer(days,1,7) || ![0,2,4,6].includes(flags)) fail();
  }
  for (const [h,fromTown,line,a,b,next,gap,count] of legs) {
    if (!integer(h,0,targets.length-1) || !integer(fromTown,0,1) || !integer(line,0,lines.length-1) ||
        !integer(a,0,stops.length-1) || !integer(b,0,stops.length-1) || !integer(next,0,stops.length-1) ||
        a===b || !integer(gap,0,220) || !integer(count,1,100)) fail();
  }
  return data;
}

// Bit 1 is towards the locality. Bit 2 is away. Never infer a reverse
// journey by reversing a list of stops or matching a route number.
function serves(state,leg) {
  const line = state.pack.lines[leg[2]];
  return (line[1]&state.day) && (!state.strict || !line[2]) &&
    (state.kind===null || state.pack.targets[leg[0]][3]===state.kind);
}

// When listing villages we only need to know if *any* hub has both
// directions. Reuse one byte per hub across the town and stop at the first pair.
export function localities(state) {
  const {pack} = state;
  const [,first,n] = pack.towns.find(t=>t[0]===state.town);
  const mask = new Uint8Array(pack.targets.length);
  const paired = [], single = [];
  for (let id=first;id<first+n;id++) {
    const [,start,count] = pack.names[id];
    mask.fill(0);
    let any = false, both = false;
    for (let i=start;i<start+count;i++) {
      const leg = pack.legs[i];
      if (!serves(state,leg)) continue;
      any = true;
      if ((mask[leg[0]] |= 1<<leg[1])===3) {
        both = true;
        break;
      }
    }
    if (both) paired.push({id,both});
    else if (any && !state.pairs) single.push({id,both});
  }
  return single.length ? paired.concat(single) : paired;
}

function directions(state) {
  const {pack,index} = state;
  const [,start,count] = pack.names[index];
  const mask = new Uint8Array(pack.targets.length);
  for (let i=start;i<start+count;i++) {
    const leg = pack.legs[i];
    if (serves(state,leg)) mask[leg[0]] |= 1<<leg[1];
  }
  return mask;
}

// For a single destination, the two directions are the only sort keys.
// Count eligible trips first so an unavailable return needs no trip objects.
function toTarget(state) {
  const {pack,index,target} = state;
  const [,first,n] = pack.names[index];
  let total = 0, outbound = 0;
  for (let i=first;i<first+n;i++) {
    const leg = pack.legs[i];
    if (leg[0]!==target || !serves(state,leg)) continue;
    total++;
    outbound+=leg[1];
  }
  const both = outbound>0 && outbound<total;
  if (!total || (state.pairs && !both)) return [];
  const list = new Array(total);
  let away = 0, back = outbound;
  for (let i=first;i<first+n;i++) {
    const leg = pack.legs[i];
    if (leg[0]!==target || !serves(state,leg)) continue;
    const out = leg[1];
    list[out ? away++ : back++] = {leg,both,out};
  }
  return list;
}

export function journeys(state) {
  if (state.target!==undefined) return toTarget(state);
  const {pack,index,pairs} = state;
  const masks = directions(state), list = [];
  const [,first,n] = pack.names[index];
  for (let i=first;i<first+n;i++) {
    const leg = pack.legs[i];
    const h = leg[0], bits = masks[h];
    if (!bits || (pairs && bits!==3) || !serves(state,leg)) continue;
    list.push({leg,both:bits===3,out:leg[1]});
  }
  return list.sort((a,b)=>Number(b.both)-Number(a.both) || b.out-a.out);
}

// Paired hubs always have an outbound ride. Visit that ride first so the
// picker follows journey order without constructing and sorting every trip.
export function destinations(state) {
  const {pack,index} = state;
  const [,first,n] = pack.names[index];
  const masks = directions(state), paired = [], single = [];
  for (let out=1;out>=0;out--) {
    for (let i=first;i<first+n;i++) {
      const leg = pack.legs[i], id = leg[0];
      if (leg[1]!==out || !masks[id] || !serves(state,leg)) continue;
      const both = masks[id]===3;
      if (both) paired.push({id,both});
      else if (!state.pairs) single.push({id,both});
      masks[id] = 0;
    }
    if (state.pairs) break;
  }
  return single.length ? paired.concat(single) : paired;
}

// Only use listed rides to the same target. Prefer documented service,
// then the same public number, then the original order.
export function returnIndex(state,trips) {
  const {at,opposite,pack:{lines}} = state;
  const current = trips[at];
  if (!current?.both) return -1;
  if (opposite!==undefined) return opposite;
  const [hub,,line] = current.leg;
  let best = -1, rank = 4;
  for (let i=0;i<trips.length;i++) {
    const {leg,out} = trips[i];
    if (leg[0]!==hub || out===current.out) continue;
    const [number,,estimated] = lines[leg[2]];
    const score = (estimated ? 2 : 0) + Number(number!==lines[line][0]);
    if (score<rank) {
      best = i;
      rank = score;
      if (!score) break;
    }
  }
  return best;
}
