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
function directions({pack,day,strict,kind},index) {
  const [,start,n] = pack.names[index], mask = new Map();
  for (let i=start;i<start+n;i++) {
    const [target,out,line] = pack.legs[i];
    if (kind!==null && pack.targets[target][3]!==kind) continue;
    const [,days,est] = pack.lines[line];
    if (!(days&day) || (strict && est)) continue;
    mask.set(target,(mask.get(target)??0) | (1<<out));
  }
  return mask;
}

export function localities(state) {
  const [,first,n] = state.pack.towns.find(t=>t[0]===state.town);
  const choices = [];
  for (let i=first;i<first+n;i++) {
    const mask = directions(state,i);
    let both = false;
    for (const bits of mask.values()) if (bits===3) both = true;
    if (both || (!state.pairs && mask.size)) choices.push({id:i,both});
  }
  return choices.sort((a,b)=>Number(b.both)-Number(a.both));
}

export function journeys(state) {
  const {pack,index,day,strict,pairs} = state;
  const masks = directions(state,index), list = [];
  const [,first,n] = pack.names[index];
  for (let i=first;i<first+n;i++) {
    const leg = pack.legs[i];
    const [h,out,l] = leg, bits = masks.get(h);
    if (state.target!==undefined && h!==state.target) continue;
    const [,days,est] = pack.lines[l];
    if (!bits || (pairs && bits!==3) || !(days&day) || (strict && est)) continue;
    list.push({leg,both:bits===3,out});
  }
  return list.sort((a,b)=>Number(b.both)-Number(a.both) || b.out-a.out);
}

// The busiest village has dozens of trips. Give each reachable destination
// a single entry, ordered by the first usable service in the normal list.
export function destinations(state) {
  const targets = new Map();
  for (const {leg,both} of journeys({...state,target:undefined})) {
    if (!targets.has(leg[0])) targets.set(leg[0],{id:leg[0],both});
  }
  return [...targets.values()];
}
