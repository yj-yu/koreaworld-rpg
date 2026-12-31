// Short approaches only. A crossing link may be an unmarked side street
// and road detail 2 includes stop lines. Neither proves a zebra crossing.
const dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
function snap(q,a,b) {
  const dx=b.x-a.x, dz=b.z-a.z;
  const t=Math.min(1,Math.max(0,((q.x-a.x)*dx+(q.z-a.z)*dz)/(dx*dx+dz*dz||1)));
  return {x:a.x+t*dx,z:a.z+t*dz};
}
const vertex = (ch,i) => ({x:ch.p[i],z:ch.p[i+1],y:i===0?ch.y0:i===ch.p.length-2?ch.y1:null});

// Only enter the nearest chain. Never synthesize an edge between nearby
// ends. The game registers an arrival within 38 m of the public pin.
function* entrance(nets,pos,cs) {
  let best=2, start, limit=1000, segments=500, checked=0;
  search: for (const {tx,tz,chs} of nets) {
    if (Math.abs((tx+.5)*cs-pos.x)>cs/2+140 || Math.abs((tz+.5)*cs-pos.z)>cs/2+140) continue;
    limit-=chs.length;
    if (limit<0) return null;
    for (const ch of chs) {
      if (++checked%128===0) yield;
      if (Math.abs(ch.x-pos.x)>ch.l+2 || Math.abs(ch.z-pos.z)>ch.l+2 || ch.wy) continue;
      for (let i=2;i<ch.p.length;i+=2) {
        if (--segments<0) return null;
        if (segments%64===0) yield;
        const v=ch.p;
        if (pos.x<Math.min(v[i-2],v[i])-best || pos.x>Math.max(v[i-2],v[i])+best ||
            pos.z<Math.min(v[i-1],v[i+1])-best || pos.z>Math.max(v[i-1],v[i+1])+best) continue;
        const q=snap(pos,vertex(ch,i-2),vertex(ch,i)), d=dist(pos,q);
        if (d<best) { best=d; start={q,ch,i}; }
        if (!best) break search;
      }
    }
  }
  return start;
}

// Search again from the same entrance when a physically blocked branch
// was the first to reach the pin. A fresh seen set allows paths to rejoin.
function* approach(nets,start,pin,blocked,budget) {
  const {q,ch,i}=start;
  if (budget.chains<2) return null;
  budget.chains-=2;
  const queue=[{ch,i,step:2,path:[]}, {ch,i:i-2,step:-2,path:[]}];
  const seen=[new Set([ch]),new Set([ch])];
  const live=c=>nets.some(n=>n.tx===c.tx && n.tz===c.tz && n.chs.includes(c));

  for (const {ch,i,step,path,link} of queue) {
    const side=step>0?0:1;
    if (blocked.sides[side].has(ch)) continue;
    for (let k=i; k>=0 && k<ch.p.length; k+=step) {
      if (--budget.vertices<0) return null;
      if (budget.vertices%32===0) yield;
      const a=path.at(-1)?.point ?? q, b=vertex(ch,k), end=snap(pin,a,b);
      const reached=dist(pin,end)<36;
      path.push({point:reached?end:b,ch,side,link:k===i?link:null});
      if (reached) return path;
    }
    // Several parallel paths can share the same end. Prefer the one
    // directly ahead over cutting sideways across the seam.
    const links=step>0 ? ch.n1 : ch.n0;
    const gap=([n,e])=>dist(path.at(-1).point,vertex(n,e?n.p.length-2:0));
    for (const edge of [...links].sort((a,b)=>gap(a)-gap(b))) {
      const [next,side,cross]=edge;
      if (!budget.chains) break;
      if (cross || next.wy || blocked.seams.has(edge) || blocked.sides[side].has(next) || seen[side].has(next) || !live(next)) continue;
      budget.chains--;
      seen[side].add(next);
      queue.push({link:edge,ch:next,i:side?next.p.length-2:0,step:side?-2:2,path:path.slice()});
    }
  }
  return null;
}

// Include the midpoint even where two different road meshes nearly touch.
function* samples(a,b) {
  const n=2*Math.ceil(dist(a,b)/1.2);
  for (let i=1;i<n;i++) yield {x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n};
  yield b;
}

export function outingGuide(sidewalks,coll,coverAt,cs) {
  let route, draft, gx, gz, prev, hint;
  // Stay on one level and use the player's collision radius.
  function clear(b,y) {
    const {x,z}=b, floor=coll.sidewalkAt(x,z,1);
    if (!(floor>-1e8 && Math.abs(floor-y)<=.45) || b.y!=null && Math.abs(b.y-floor)>.55 ||
        coverAt(x,z)===3 || coll.roofAt(x,z,Infinity)>-1e8 || coll.push({x,z},.4,floor+.5)) return false;
    b.y=floor;
    return true;
  }
  // No hint until the whole approach checks out. At most eight new points
  // per update even when the player stays still during verification.
  function* verify(pin) {
    const origin=prev;
    if (!clear(origin,origin.y)) return null;
    yield;
    const nets=sidewalks.active(Math.floor(origin.x/cs),Math.floor(origin.z/cs));
    const start=yield* entrance(nets,origin,cs);
    if (!start) return null;
    const blocked={sides:[new Set(),new Set()],seams:new Set()};
    const budget={vertices:140,chains:24};
    const points=[];
    let probes=0, previous=[];
    // Share the original search and collision limits across all attempts.
    // Keep the verified prefix only for this one search and network version.
    retry: for (let attempt=0;attempt<3;attempt++) {
      const path=yield* approach(nets,start,pin,blocked,budget);
      if (!path) return null;
      yield;
      const legs=[{point:start.q},...path];
      let i=0;
      while (i<previous.length && i<legs.length) {
        const a=previous[i], b=legs[i];
        if (a.ch!==b.ch || a.side!==b.side || a.link!==b.link ||
            a.point.x!==b.point.x || a.point.z!==b.point.z || a.point.y!==b.point.y) break;
        b.until=a.until;
        i++;
      }
      points.length=i?legs[i-1].until:0;
      let a=points.at(-1) ?? origin, end=performance.now()+.5;
      for (;i<legs.length;i++) {
        const leg=legs[i];
        const b={...leg.point};
        for (const q of samples(a,b)) {
          if (++probes>300) return null;
          if (!clear(q,a.y)) {
            if (!leg.ch) return null;
            // A broken seam rules out that link, not other entrances
            // to the same pavement. Never reuse a partial failed leg.
            if (leg.link) blocked.seams.add(leg.link);
            else blocked.sides[leg.side].add(leg.ch);
            previous=legs.slice(0,i);
            yield;
            continue retry;
          }
          points.push(q);
          if (dist(pin,q)<36) return points;
          a=q;
          if (points.length%8===0 || points.length%4===0 && performance.now()>=end) {
            yield;
            end=performance.now()+.5;
          }
        }
        leg.until=points.length;
        b.end=true;
      }
      return null;
    }
    return null;
  }
  function guide(pin,p,changed) {
    guide.pending=false;
    const d=dist(pin,p);
    if (!(d>38 && d<150) || !Number.isFinite(p.y) || !coll.roadReady) {
      prev=route=draft=hint=null;
      return null;
    }
    // Walkers can travel several metres while a long approach is checked.
    // Do not restart the search every few steps. Rejoin at current feet.
    const pending=draft || route && !hint, moved=prev?dist(prev,p):0;
    // After a failed search keep the direct bearing until we move far
    // enough to find another pavement. Avoid flashing a check every few steps.
    if (!prev || gx!==pin.x || gz!==pin.z || changed || moved>(pending?24:route?3:10) ||
        Math.abs(prev.y-p.y)>.45+(pending ? .15*moved : 0)) {
      gx=pin.x; gz=pin.z;
      prev={x:p.x,y:p.y,z:p.z};
      route=draft=hint=null;
      draft=verify(pin);
    }
    if (draft) {
      // Never force a pending collider to build. Distinguish checking a
      // route from giving up so the compass cannot flash a direct bearing.
      guide.pending=true;
      if (!coll.roadReady(prev.x,prev.z,210)) return prev=draft=null;
      const step=draft.next();
      if (!step.done) return null;
      draft=null;
      route=step.value;
      guide.pending=!!route;
      return null;
    }
    if (!route || hint && moved<.3) return hint;
    prev={x:p.x,y:p.y,z:p.z};
    while (route.length>1 && (dist(route[0],p)<.82 ||
        dist(route[1],p)<=dist(route[0],p))) route.shift();
    let i=0;
    while (i<route.length-1 && !route[i].end && dist(route[i],p)<1.9) i++;
    const b=route[i];
    // Check the direction from the actual position, including any corner
    // cut by skipping a waypoint. Only look about 2 m ahead for the compass.
    if (!coll.roadReady(p.x,p.z,32)) {
      guide.pending=true;
      return prev=route=hint=null;
    }
    if (dist(b,p)>2.8 || !clear(prev,p.y)) return route=hint=null;
    let y=prev.y;
    for (const q of samples(p,b)) {
      if (!clear(q,y)) return route=hint=null;
      y=q.y;
    }
    return hint={x:b.x,z:b.z,crossing:false};
  }
  guide.pending=false;
  return guide;
}
