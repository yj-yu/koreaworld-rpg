// Adjacent strips on a broad, one-way fork end at different XZ centres.
// Certify a connection only when the directed lane table and the actual
// worker decks agree. A nearby centre or a shared graph node alone is unsafe.
const { abs, hypot, round } = Math;
const endKey = (p, e, w, f) => [e,round(p[0]*10),round(p[1]*10),round(w*10),f].join(',');
const routeKey = p => [...p[0],...p.at(-1)].map(round).join(',');

function section(r, end) {
  const [x,z]=r.pts.at(end?-1:0), [a,b]=r.pts.at(end?-2:1);
  const len=hypot(a-x,b-z)*(end?-1:1);
  return { x,z, ux:(a-x)/len, uz:(b-z)/len, y:r.ys.at(end?-1:0) };
}

// Clip one end face against the other lane in its own coordinates.
// A turn can leave daylight at the outside of a wide deck even when
// the two centre points coincide. Check usable width on BOTH faces.
export function lanesMeet(a,b,from,to) {
  const u=section(a,true), v=section(b,false);
  const cosine=u.ux*v.ux+u.uz*v.uz;
  if (!(abs(u.y-v.y)<.05 && cosine>.98)) return false;
  function contact(p,q,i,j,h,k,sign) {
    const x=p.x-q.x, z=p.z-q.z;
    const side=z*q.ux-x*q.uz, along=sign*(x*q.ux+z*q.uz);
    const slope=sign*(p.ux*q.uz-p.uz*q.ux);
    const left=h.w*(i/h.n-.5), other=k.w*(j/k.n-.5)-side;
    let lo=Math.max(left,other/cosine);
    let hi=Math.min(left+h.w/h.n,(other+k.w/k.n)/cosine);
    // At lateral offset t the overlap is along + slope*t.
    if (abs(slope)<1e-9) {
      if (along<0 || along>8) return false;
    } else {
      const a=-along/slope, b=(8-along)/slope;
      lo=Math.max(lo,Math.min(a,b));
      hi=Math.min(hi,Math.max(a,b));
    }
    return hi-lo>=2.7;
  }
  return contact(u,v,from,to,a,b,1) && contact(v,u,to,from,b,a,-1);
}

export async function forkContacts(map,roads) {
  const ends=new Set(), cells=new Set();
  for (const key of Object.keys(map.routedDecks||{})) {
    const [x,z,u,v]=key.split(',');
    ends.add(x+','+z);
    ends.add(u+','+v);
  }
  for (const {c,pts,tx,tz} of roads) {
    if (c!==0 || !ends.size) continue;
    for (const j of [0,pts.length-2]) {
      if (ends.has(round(pts[j])+','+round(pts[j+1]))) cells.add(tx+','+tz);
    }
  }
  const pieces=[], contacts=new Set();
  if (cells.size) {
    const {roadWorker}=await import('./seoul-road-worker.mjs');
    const build=await roadWorker();
    for (const cell of cells) {
      const [x,z]=cell.split(',').map(Number);
      for (const r of build(x,z,true)?.roadSegs||[]) {
        if (r.c!==0 || !r.o || !r.ys) continue;
        const key=routeKey(r.pts), id=map.routedDecks[key];
        if (id!=null) pieces.push({...r,id,n:map.deckSections[key]});
      }
    }
  }
  let count=0;
  for (const a of pieces) for (const b of pieces) {
    const lanes=map.laneRoutes?.[a.id];
    if (lanes?.length!==a.n || !lanes.some(([target])=>target===b.id)) continue;
    const from=map.mapRoads[a.id], to=map.mapRoads[b.id];
    if (from.at(-2)!==to[2] || from.at(-1)!==to[3]) continue;
    if (!lanes.every(([target,k],i)=>target!==b.id ||
        k>=0 && k<b.n && lanesMeet(a,b,i,k))) continue;
    contacts.add(endKey(a.pts.at(-1),1,a.w,a.f));
    contacts.add(endKey(b.pts[0],0,b.w,b.f));
    count++;
  }
  return { count, has(r,e) {
    const p=r.pts, j=e?p.length-2:0;
    return contacts.has(endKey([p[j],p[j+1]],e,r.w,r.flags));
  }};
}
