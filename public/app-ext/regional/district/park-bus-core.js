const integer = (value,lo,hi)=>Number.isSafeInteger(value) && value>=lo && value<=hi;
const label = s=>typeof s==='string' && s.trim() && s.length<=120 && !/[<>\p{Cc}\p{Cf}]/u.test(s);
const point = ([name,x,z])=>label(name) && integer(x,-250000,440000) && integer(z,-190000,515000);
const bad = ()=>{ throw Error('Invalid district park bus data'); };

// Validate once before exposing a complete view. Keep the compact tables
// rather than allocating an object graph for every possible direction.
export function checkPack(data,district,area) {
  if (data?.v!==1 || data.district!==district || data.area!==area || !label(area)) bad();
  const {parks,lines,hubs,stops,legs} = data;
  for (const rows of [parks,lines,hubs,stops,legs]) {
    if (!Array.isArray(rows) || !integer(rows.length,1,2000) || !rows.every(Array.isArray)) bad();
  }
  let offset = 0;
  for (const p of parks) {
    if (!point(p) || !integer(p[3],0,5) || !/^20\d\d-\d\d-\d\d$/.test(p[4]) ||
        p[4]<'2025-01-01' || p[5]!==offset || !integer(p[6],1,legs.length)) bad();
    offset += p[6];
  }
  if (offset!==legs.length || !stops.every(point)) bad();
  for (const h of hubs) if (!point(h) || !label(h[3]) || !integer(h[4],0,1)) bad();
  for (const [no,days,est] of lines) {
    if (!label(no) || !integer(days,1,7) || ![0,2,4,6].includes(est)) bad();
  }
  for (const [h,back,l,a,b,next,first,last,i,n] of legs) {
    if (!integer(h,0,hubs.length-1) || !integer(back,0,1) || !integer(l,0,lines.length-1) ||
        !integer(a,0,stops.length-1) || !integer(b,0,stops.length-1) || a===b ||
        !integer(next,0,stops.length-1) || !integer(first,0,back ? 200 : 280) ||
        !integer(last,0,back ? 280 : 200) || !integer(i,0,10000) || !integer(n,1,100)) bad();
  }
  return data;
}

export const PAGE = 6;
function matches(state,row) {
  const line = state.pack.lines[row[2]];
  return row[1]===state.back && (line[1]&state.day) && (!state.strict || line[2]===0);
}

export function parkList(state) {
  const {pack,pos} = state;
  const list = [];
  for (const [id,p] of pack.parks.entries()) {
    const [,x,z,,,start,count] = p;
    for (let j=start;j<start+count;j++) if (matches(state,pack.legs[j])) {
      list.push({id,distance:Math.hypot(x-pos.x,z-pos.z)});
      break;
    }
  }
  return list.sort((a,b)=>a.distance-b.distance || a.id-b.id);
}

export function parkTrips(state,id) {
  if (!integer(id,0,state.pack.parks.length-1)) bad();
  const {parks,legs,lines} = state.pack;
  const [,,,,,start,count] = parks[id];
  const found = [];
  for (let j=start;j<start+count;j++) {
    const row = legs[j];
    if (!matches(state,row)) continue;
    // Same route number at another interchange is a different transfer.
    // A fully documented choice is baked ahead of any time estimate.
    if (found.some(r=>r[0]===row[0] && lines[r[2]][0]===lines[row[2]][0])) continue;
    found.push(row);
  }
  return found;
}

export function change(state,action) {
  const next = {...state};
  if (action==='list') next.park = null;
  else if (action==='out' || action==='back' || action==='strict' || /^day[124]$/.test(action)) {
    if (action==='strict') next.strict = !next.strict;
    else if (action.startsWith('day')) next.day = Number(action[3]);
    else next.back = Number(action==='back');
    next.page = 0;
  } else if (action==='prev' || action==='next') {
    if (state.park!==null) bad();
    next.page += action==='next' ? 1 : -1;
    if (next.page<0 || next.page*PAGE>=parkList(next).length) bad();
  } else if (/^pick(0|[1-9]\d{0,3})$/.test(action)) {
    const id = Number(action.slice(4));
    const offset = state.page*PAGE;
    if (!parkList(state).slice(offset,offset+PAGE).some(item=>item.id===id)) bad();
    next.park = id;
  } else if (action==='earlier' || action==='later') {
    next.trip += action==='earlier' ? -1 : 1;
    if (next.trip<0 || next.trip>=parkTrips(next,next.park).length) bad();
    return next;
  } else bad();
  next.trip = 0;
  return next;
}
