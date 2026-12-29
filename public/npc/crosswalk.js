import { hypot } from '../lib/hyp.js';

// The worker uses detail 2 for a whole approach. Only v in [0, 3.6]
// is the zebra. Beyond it are the stop bar and arrows. Surveyed paint is
// clipped to the asphalt and replaces some of the old pads by index only.
// Recover the walking axis from a live triangle under (u=0, v=1.8).
const {abs, ceil, floor, max, min, round} = Math;
// A list made before (keepCrossings) is handed out as copies: callers add to their crossings.
export function* paintedCrossings(pk) {
  if (pk.bars) return pk.bars.map(p => ({...p}));
  const bars = [];
  yield* roadPaint(pk, bars, null);
  return bars;
}

// Read the live triangles once, in index order. The smallest half width that can
// have a centre line is 5 m. The worker packs tenths of a metre above four flags
// and the shader rounds to the nearest code before subtracting any narrowing.
function* roadPaint(pk, bars, lines) {
  const {idx, pos, uv, detail, col} = pk;
  if (!idx || !pos || !uv || !col || !detail) return [];
  if (!lines && detail.indexOf(2) < 0) return;
  const seen = bars && new Map();
  // Split the combined work across the two scans' old pause points.
  // Standalone queries still yield every 2048 triangles.
  const mask = bars && lines ? 1023 : 2047;
  for (let i=0; i<idx.length; i+=3) {
    if (!(i & mask)) yield;
    const a=idx[i], d=detail[a];
    if (d!==2 || !bars) {
      if (lines && d>=5*10*16-.5) addLine(pk, i, a, d, lines);
      continue;
    }
    const b=idx[i+1], c=idx[i+2], u=uv[2*a], v=uv[2*a+1]-1.8;
    const bu=uv[2*b]-u, bv=uv[2*b+1]-1.8-v, cu=uv[2*c]-u, cv=uv[2*c+1]-1.8-v;
    const det=bu*cv-cu*bv;
    if (abs(det)<.0001) continue;
    const q=(v*cu-u*cv)/det, r=(u*bv-v*bu)/det;
    if (q<-.0001 || r<-.0001 || q+r>1.0001) continue;
    const dx=pos[3*b]-pos[3*a], dz=pos[3*b+2]-pos[3*a+2];
    const ex=pos[3*c]-pos[3*a], ez=pos[3*c+2]-pos[3*a+2];
    const x=pos[3*a]+dx*q+ex*r, z=pos[3*a+2]+dz*q+ez*r;
    let id=round(x*10)*1e6+round(z*10);
    // A diagonal pair can share one decimetre cell. Keep both walking
    // axes while collapsing repeated triangles of the same stripe.
    const prior=seen.get(id);
    if(prior && col[3*a+1]<=32)continue;
    const nx=dx*cv-ex*bv, nz=dz*cv-ez*bv, scale=hypot(nx,nz);
    if (abs(scale/abs(det)-1)>.04) continue;
    const w=col[3*a]*30, depth=1.8*hypot(dx*cu-ex*bu,dz*cu-ez*bu)/abs(det);
    if (!(w>1 && depth>.45 && depth<=11)) continue;
    if(prior) {
      if(abs(prior.ux*nx+prior.uz*nz)>.8*scale)continue;
      id+='X';
      if(seen.has(id))continue;
    }
    const band={x,z,ux:nx/scale,uz:nz/scale,w,depth};
    seen.set(id,band);
    bars.push(band);
  }
  if (lines) return Float32Array.from(lines);
}

// The width of a zebra is written in the colours of the road, and the city gives those back once the graphics card has them
// (src/streamer.js). So the crossings of a road are looked up while it is built, once for the walkers, tactile paving, fences and trees.
export function* keepCrossings(pk) {
  if (pk && !pk.bars) {
    // bars also signals that the job is complete. Never publish it halfway through.
    const bars = [], mid = yield* roadPaint(pk, bars, []);
    pk.bars = bars;
    pk.mid = mid;
  }
}

// Where the yellow centre lines of the wide streets are drawn: pieces [x, z, X, Z, ...] half way between the two stripes. A two way street
// has them in its middle, one half of a divided street at its left edge or as far in as its median says. The numbers are those that the
// road shader reads (ownLanes in traffic-ext/hd-paint.js): kind and half width in the detail, the median in the first colour.
export function* middleLines(pk) {
  return yield* roadPaint(pk, null, []);
}

function addLine({idx, pos, uv, col}, i, a, d, out) {
  const code=floor(d+.5), full=floor(code/16)*.1, half=full-32*max(0,d-code-.375), one=code&1;
  if (!(half>=(one ? 5 : 6)) || code&14 && (code&6)!==2) return; // no expressway, no roundabout, no bus lane by the kerb
  let at=0;
  if (one) {
    let bits=floor(max(0,-4*col[3*a]));
    const bus=bits>=131072;
    if (bus) bits-=131072;
    const m=floor(bits/512), band=floor((m-1)/9);
    let gap=3+(m-1)%9;
    gap+=max(0,gap-7)+max(0,gap-8);
    if (gap>=11) gap++;
    const med=max(0,-.05*(floor(bits/256)%2-(bus ? 11+gap : m)+1));
    at=(med>=.49 ? med-(bus ? .5*(band-13+max(0,band-20)) : 0) : .02)-half;
  }
  at*=full/(5*half); // the strip counts its width in fives of metres
  let n=0, x, z;
  for (let j=0; j<3; j++) {
    const p=idx[i+j], q=idx[i+(j+1)%3], u=uv[2*p]-at, v=uv[2*q]-at;
    if (u<0===v<0) continue;
    const t=u/(u-v), X=pos[3*p]+(pos[3*q]-pos[3*p])*t, Z=pos[3*p+2]+(pos[3*q+2]-pos[3*p+2])*t;
    if (n++) { if (hypot(X-x,Z-z)>.05) out.push(x,z,X,Z); } else { x=X; z=Z; }
  }
}

// Would a thing at (x, z) stand in the way of those who step on or off one of these crossings?
export const inMouth = (bars, x, z, back=2.4, side=.3) => !!bars?.some(p => {
  const dx=x-p.x, dz=z-p.z;
  return abs(dx*p.ux+dz*p.uz)<p.w+back && abs(dx*p.uz-dz*p.ux)<p.depth/2+side;
});

// The road collider includes the stop bar in sidewalkAt(x,z,2).
// A short connector through it should not bypass a nearby zebra.
export function crossingIndex(nets,key) {
  const grid=new Map();
  for (const n of nets) for (const p of n.bars || []) {
    const k=key(p.x,p.z);
    (grid.get(k) || grid.set(k,[]).get(k)).push(p);
  }
  function near(x,z,hit) {
    for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) {
      const rows=grid.get(key(x+19*i,z+19*j));
      if (rows) for (const p of rows) if (hit(p)) return true;
    }
    return false;
  }
  const paint=(x,z)=>near(x,z,p=>onBar(p,x,z));
  // A divided street can have one pad per carriageway. Only try a
  // continuous, almost collinear pair. A missing median is checked below.
  const join=p=>{
    let best;
    const test=q=>{
      if (p.x>q.x || p.x===q.x && p.z>=q.z || abs(p.ux*q.ux+p.uz*q.uz)<.985) return;
      const dx=q.x-p.x, dz=q.z-p.z, d=hypot(dx,dz);
      if (abs(dx*p.uz-dz*p.ux)>1 || abs(dx*q.uz-dz*q.ux)>1 ||
          d>p.w+q.w+.025 || d<p.w+q.w-2.5 || d<4) return;
      const ux=dx/d, uz=dz/d, w=(d+p.w+q.w)*.5;
      best={x:p.x+(w-p.w)*ux,z:p.z+(w-p.w)*uz,ux,uz,w,depth:min(p.depth,q.depth),p,q};
      return true;
    };
    if (!near(p.x+p.w*p.ux,p.z+p.w*p.uz,test))
      near(p.x-p.w*p.ux,p.z-p.w*p.uz,test);
    return best;
  };
  return {paint,join};
}
function onBar(p,x,z) {
  const dx=x-p.x, dz=z-p.z;
  return abs(dx*p.ux+dz*p.uz)<=p.w+.03 && abs(dx*p.uz-dz*p.ux)<=p.depth-.12;
}
// ext: the pad's run-on to a curved corner kerb past the paint (connect)
export const onCrossing=(p,x,z)=>(p.p ? onBar(p.p,x,z) || onBar(p.q,x,z) : onBar(p,x,z)) || p.ext>0 && onBar({...p,w:p.ext},x,z);

// Find room to wait well behind each kerb, then sample the whole route.
// Keep the two ends on the ground. Never join a deck to the road below.
function landing(bar,dir,sidewalk,floorOk,offset) {
  const {x,z,ux,uz,w}=bar;
  // The crossing axis can meet a corner cut out of a sidewalk. Move
  // inside the marked width, never onto the stop line beside it.
  const reach=min(1.3,bar.depth-.57);
  // A curved corner kerb (public/structs/sidewalk-corners.js) can stand a
  // few metres past the zebra's end; the pad runs on under it, so look
  // that far too, after the usual spots.
  // The run-on must be paved all the way to the kerb.
  function paved(t,side) {
    for (let k=w;k<t;k+=.2)
      if (sidewalk(x+dir*k*ux-side*uz,z+dir*k*uz+side*ux,2)<=-1e8) return false;
    return true;
  }
  for (const T of [[w+.1,w-.8,w-1.7],[w+.8,w+1.6,w+2.6,w+3.8]]) for (const side of offset==null ? [0,reach,-reach] : [offset]) {
    for (const t of T) {
      const px=x+dir*t*ux-side*uz, pz=z+dir*t*uz+side*ux;
      if (sidewalk(px,pz)<=-1e8 || t>w+.5 && !paved(t,side)) continue;
      const ax=px+dir*.65*ux, az=pz+dir*.65*uz, y=sidewalk(ax,az);
      if (floorOk(ax,az,y) && sidewalk(ax+dir*.22*ux,az+dir*.22*uz)>-1e8)
        return [ax,az,y];
    }
  }
}

// Only surveyed approaches checked in both directions against the traffic
// graph and street fixtures. Project the two pavement ends onto the
// zebra, take their mean lateral shift and set back 1.35 m from each
// kerb. Never extend the paint or use a general unmarked-road fallback.
const approaches=[
  // Yongsan, 37.5359619 126.9627956. Keep the adjacent fenced crossing out.
  // The two generated bollards are 0.67 and 0.75 m from this line,
  // roughly 0.9 m before the landing. Keep 0.55 m clear of either post.
  {x:-1341.6,z:3388.2,w:9.4,depth:1.9,ux:.631,uz:.776,start:-11.1,end:10.25,shift:.456,inbound:1928,gateSlope:.1}
];
// A return to the waiting point must pass through the same opening.
export function fitsKerb(p,x,z) {
  const site=p?.site;
  if (!site?.gateSlope) return true;
  const u=x-p.x, v=z-p.z, distance=site.end-u*p.ux-v*p.uz;
  return abs(u*p.uz-v*p.ux-site.shift)<=site.gateSlope*max(1,distance);
}

export const crossingPace=(speed,length)=>max(speed,length/17);

export function* zebraLinks(nets, all, grid, key, edges, sidewalk, roof, height, cover, index, coll) {
  const floorOk=(x,z,y)=>y>-1e8 && abs(y-height(x,z))<.85 && roof(x,z)<=-1e8 && cover(x,z)!==3;
  function clear(a,b,cross) {
    const dx=b[0]-a[0], dz=b[1]-a[1], d=hypot(dx,dz), n=2*ceil(d/(cross?1:1.6));
    // The normal samples can straddle a clipped corner. Check both sides
    // of the 75 cm kerb setback in the actual direction of travel.
    if (cross) for (const t of [.7,.8]) {
      const x=dx*t/d, z=dz*t/d;
      if (sidewalk(a[0]+x,a[1]+z,2)<=-1e8 || sidewalk(b[0]-x,b[1]-z,2)<=-1e8) return false;
    }
    let last=a[2];
    for (let i=1; i<n; i++) {
      const x=a[0]+dx*i/n, z=a[1]+dz*i/n, y=sidewalk(x,z,cross?2:1);
      if (!floorOk(x,z,y) || abs(y-last)>.36) return false;
      if (cross && !onCrossing(cross,x,z) && (i>3 && i<n-3 || sidewalk(x,z)<=-1e8)) return false;
      last=y;
    }
    return abs(last-b[2])<=.36;
  }
  // Reuse the ordinary linker's endpoint grid. Both approaches must stay
  // on pavement all the way to a reachable kerb.
  // Each chain can be in the grid twice, once per endpoint. Keep the
  // first visit order while doing the ground checks once per search.
  const seen=new Uint32Array(all.length);
  let search=0;
  // Every ground check along a way takes up to a millisecond on a fresh street: hand the slice back after each one.
  function* nearest(a, corners) {
    search++;
    let best, spare, limit=16;
    for (let x=-1;x<=1;x++) for (let z=-1;z<=1;z++) {
      const ids=grid.get(key(a[0]+19*x,a[1]+19*z));
      if (!ids) continue;
      for (const i of ids) {
        if (seen[i]===search) continue;
        seen[i]=search;
        const c=all[i];
        if (c.c>4) continue;
        for (let e=0;e<2;e++) {
          const k=e?c.p.length-2:0, px=c.p[k], pz=c.p[k+1], y=e?c.y1:c.y0;
          const d=hypot(px-a[0],pz-a[1]);
          if (corners && d<=8 && edges.get(c)[e?'n1':'n0'].some(q=>q[2] && !q[3] && q[0].c<=4))
            corners.push([c,e]);
          if (d>=16 || d>=limit && (d>=(spare?.[2]??7) || edges.get(c)[e?'n1':'n0'].length)) continue;
          if (d>=limit && c===best[0] || !floorOk(px,pz,y)) continue;
          const open=clear(a,[px,pz,y],false);
          yield;
          if (!open) continue;
          if (d<limit) {
            if (best && c!==best[0] && limit<7 && !edges.get(best[0])[best[1]?'n1':'n0'].length) spare=best;
            if (spare?.[0]===c) spare=null;
            best=[c,e,d]; limit=d;
          } else spare=[c,e,d];
        }
      }
    }
    return best && [best,spare];
  }
  function* kerbLip(p,site) {
    const {x,z,ux,uz,w}=p;
    if (!coll || p.p || abs(w-site.w)>.02 || abs(p.depth-site.depth)>.02 ||
        abs(ux-site.ux)>.002 || abs(uz-site.uz)>.002) return;
    const {shift,start,end}=site;
    // Recheck the actual surfaces at load time. The only permitted gap
    // is a short, level lip between the northwestern end and the kerb.
    let last, a, b;
    const n=ceil((end-start)*5);
    for (let i=0;i<=n;i++) {
      const t=start+(end-start)*i/n, px=x+t*ux+shift*uz, pz=z+t*uz-shift*ux;
      const sw=sidewalk(px,pz), y=sw>-1e8 ? sw : coll.roadAt(px,pz);
      if (!floorOk(px,pz,y) || i && abs(last-y)>.3 || coll.push({x:px,z:pz},.4,y)) return;
      if (sw<=-1e8) {
        if (t < -w-.5 || t>w) return;
        const pad=sidewalk(px,pz,2)>-1e8;
        if (t < -w ? pad || coll.kindAt(px,pz)!==1 : !pad) return;
      }
      if (!i) a=[px,pz,y];
      if (i===n) b=[px,pz,y];
      last=y;
    }
    const l=(yield* nearest(a))?.[0], r=(yield* nearest(b))?.[0];
    if (l?.[2]<=1.5 && r?.[2]<=1.5) add(l,r,a,b,{...p,site});
  }
  function* connect(p) {
    if (p.w<2.5 || p.w>16.5 || p.depth<.85) return;
    const a=landing(p,-1,sidewalk,floorOk), b=a && landing(p,1,sidewalk,floorOk);
    if (!b) {
      for(const site of approaches) if(abs(site.x-p.x)<.02 && abs(site.z-p.z)<.02) yield* kerbLip(p,site);
      return;
    }
    if (!coll?.crossingPaved || coll.crossingPaved(a,b)) return yield* route(p,a,b);
    // A clipped pad can stop short at just one end. Work outwards to
    // the usable edges, keeping shoulder room within the same paint.
    const reach=min(2.4,p.depth-.57), stride=.2, steps=ceil(reach/stride);
    for (const sign of [-1,1]) {
      let left=a, right=b;
      for (let i=1;i<=steps;i++) {
        yield;
        const side=sign*min(reach,i*stride);
        const l=landing(p,-1,sidewalk,floorOk,side), r=landing(p,1,sidewalk,floorOk,side);
        if ((yield* tryLine(l,r)) || (yield* tryLine(l,right)) || (yield* tryLine(left,r))) return;
        left=l; right=r;
      }
    }
    function* tryLine(l,r) {
      return l && r && coll.crossingPaved(l,r) && (yield* route(p,l,r));
    }
  }
  function padFor(p,a,b) {
    // A curved corner can put the kerb beyond the end of the first pad.
    const reachW=max(...[a,b].map(q=>abs((q[0]-p.x)*p.ux+(q[1]-p.z)*p.uz)-.6));
    return reachW>p.w ? {...p,ext:reachW} : p;
  }
  function* route(bar,a,b) {
    const p=padFor(bar,a,b);
    if (hypot(a[0]-b[0],a[1]-b[1])>34 || !clear(a,b,p)) return;
    const corners=coll?.crossingPaved && [];
    yield;
    const l=yield* nearest(a,corners), r=l && (yield* nearest(b));
    if (!r) return;
    add(l[0],r[0],a,b,p);
    if (l[1]) add(l[1],r[0],a,b,p);
    if (r[1]) add(l[0],r[1],a,b,p);
    if (corners?.length) queue.push({corners,a,b,p,bar});
    return true;
  }
  // If this kerb already lies on the last straight section of the
  // pavement, don't walk past it and turn around to reach it again.
  function onApproach([c,e],point) {
    const i=e?c.p.length-2:0, k=e?i-2:i+2;
    const dx=c.p[k]-c.p[i], dz=c.p[k+1]-c.p[i+1], len=hypot(dx,dz);
    const x=point[0]-c.p[i], z=point[1]-c.p[i+1], along=dx*x+dz*z;
    return along>.7*len && along<len*len && abs(x*dz-z*dx)<.45*len;
  }
  // cutAtZebras leaves two ways off the same kerb. A direct link to
  // the other piece can still run diagonally across unmarked asphalt.
  // Keep its destination, but use the same waiting points both ways.
  const links=([c,e])=>edges.get(c)[e?'n1':'n0'];
  const cut=([c,e])=>c[e?'cut1':'cut0'];
  function guide(A,q,back,a,b,p) {
    const skipA=onApproach(A,a), skipB=onApproach(q,b);
    q.push([a[0],a[1],b[0],b[1]],skipA,skipB,p);
    if (back) back.push([b[0],b[1],a[0],a[1]],skipB,skipA,p);
  }
  function shareLanding(A,B,a,b,p) {
    const id=cut(B);
    if (!id) return;
    for (const q of links(A)) {
      if (!q[2] || q[3] || cut(q)!==id) continue;
      const back=links(q).find(l=>l[0]===A[0] && l[1]===A[1]);
      if (back && (!back[2] || back[3])) continue;
      guide(A,q,back,a,b,p);
    }
  }
  function add(A,B,a,b,p) {
    if (A[0]===B[0]) return;
    const la=links(A), lb=links(B);
    const ia=la.findIndex(q=>q[0]===B[0] && q[1]===B[1]), ib=lb.findIndex(q=>q[0]===A[0] && q[1]===A[1]);
    if (la.length>=5 || lb.length>=5 || la[ia]?.[3] || p.site && (ia>=0 || ib>=0)) return;
    if (ia>=0) la.splice(ia,1);
    if (ib>=0) lb.splice(ib,1);
    const skipA=onApproach(A,a), skipB=onApproach(B,b);
    la.push([B[0],B[1],true,[a[0],a[1],b[0],b[1]],skipA,skipB,p]);
    lb.push([A[0],A[1],true,[b[0],b[1],a[0],a[1]],skipB,skipA,p]);
    if (!p.site) {
      shareLanding(A,B,a,b,p);
      shareLanding(B,A,b,a,p);
    }
  }
  const queue=[];
  for (const n of nets) for (const p of n.bars || []) {
    yield;
    yield* connect(p);
    const paired=index.join(p);
    if (paired) { yield; yield* connect(paired); }
  }
  // A corner shortcut can start a few metres beyond the chain chosen
  // above. Keep the original destination, approaching the same zebra on
  // foot if both legs are on pavement and the shortcut leaves the paint.
  // Both approaches must be short (8 m), and the detour at most 65%.
  // These are routing estimates, in addition to the actual ground checks.
  const endpoint=([c,e])=>e?[c.p.at(-2),c.p.at(-1),c.y1]:[c.p[0],c.p[1],c.y0];
  const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
  const approach=(a,from)=>clear(a,from,false) && coll.crossingPaved(a,from,true);
  function corner(p,dir,point) {
    // The centre line can be reachable from the nearest path but cut
    // across asphalt from a side street. Project each end independently
    // inside the paint, leaving the same shoulder room as connect().
    const side=(point[1]-p.z)*p.ux-(point[0]-p.x)*p.uz, reach=min(2.4,p.depth-.57);
    return landing(p,dir,sidewalk,floorOk,max(-reach,min(side,reach)));
  }
  function distanceVia(from,to,d,a,b) {
    const r=dist(to,b);
    if (r>8) return Infinity;
    const l=dist(from,a), len=dist(a,b);
    if (l>8 || len>34 || l+r+len>1.65*d ||
        (from[0]-to[0])*(a[0]-b[0])+(from[1]-to[1])*(a[1]-b[1])<d*len*.65) return Infinity;
    return l+r+len;
  }
  const best=new Map();
  for (const {corners,a,b,p,bar} of queue) for (const A of corners) {
    yield;
    const from=endpoint(A);
    for (const q of links(A)) {
      if (!q[2] || q[3] || q[0].c>4) continue;
      const to=endpoint(q), d=dist(from,to), limit=best.get(q)?.walk??Infinity;
      if (d<7) continue;
      let l=a, r=b, walk=distanceVia(from,to,d,a,b);
      if (walk>=limit) continue;
      const back=links(q).find(v=>v[0]===A[0] && v[1]===A[1]);
      if (!back?.[2] || back[3] || !floorOk(...from) || !floorOk(...to) ||
          coll.crossingPaved(from,to)) continue;
      let pad=p;
      const left=approach(a,from), right=approach(b,to);
      if (!left || !right) {
        yield;
        if (!left) l=corner(bar,-1,from);
        if (!right) r=corner(bar,1,to);
        if (!l || !r) continue;
        walk=distanceVia(from,to,d,l,r);
        if (walk>=limit || (!left && !approach(l,from)) || (!right && !approach(r,to))) continue;
        if (!coll.crossingPaved(l,r)) continue;
        pad=padFor(bar,l,r);
        if (!clear(l,r,pad)) continue;
      }
      const choice={back,a:l,b:r,p:pad,A,walk,q};
      best.set(q,choice);
      best.set(back,choice);
    }
  }
  for (const {q,back,a,b,p,A} of best.values()) if (!q[3]) guide(A,q,back,a,b,p);
}

// Only queried at the kerb. The first two seconds of the ordinary 21 s
// phase leave time for a brisk walk over a wide road. The all-axis phase
// lasts just 13 s. A junction without lights returns true for every probe.
export function crossingClear(a, traffic, go, mx,mz,dx,dz, via=a._np?.via) {
  const d=hypot(dx,dz);
  const site=via?.[6]?.site;
  if (site) {
    const light=traffic?.pedLight?.(mx,mz), edge=traffic?.graph?.edges?.[site.inbound];
    // Do not start on a flashing junction, a missing approach or
    // an unbound stop line while the local traffic tiles are loading.
    if (!light || !go || edge?.hd?.fallback==null || !(edge.sr>12) ||
        !edge.hd.zones?.length || light!==traffic.graph.lights[edge.el] ||
        go(mx,mz,-dz,dx,0,1)) return false;
  }
  const speed=crossingPace(a.spd,d), time=d/speed;
  if (time>5 && go) {
    const light=traffic?.pedLight?.(mx,mz);
    if (light || !traffic?.pedLight) {
      if (time>8 && (!go(mx,mz,dx,dz,2.6,1) || !go(mx,mz,dx,dz,5,1))) return false;
      // Probe the light's axes. At a skew junction the walk vector and
      // its normal can both match the very same green. The five-second
      // probe also catches a scramble ending just before the next green.
      const x=light ? light[2] : dx, z=light ? light[3] : dz;
      if (go(mx,mz,-z,x,0,1) && go(mx,mz,x,z,0,1) &&
          (!go(mx,mz,dx,dz,5,1) || !go(mx,mz,dx,dz,10,1))) return false;
    }
  }
  // Relative motion against the vehicle's length and width. Check the
  // whole crossing for a stopped queue, the next four seconds for traffic.
  if (traffic?.agents) for (const v of traffic.agents) {
    if (!v.active) continue;
    const m=v.motion;
    if (abs(m[5]-a.y)>1.8) continue;
    const x=a.x-m[4], z=a.z-m[6], fx=m[7], fz=m[8];
    const al=x*fx+z*fz, side=x*fz-z*fx;
    const va=(dx*fx+dz*fz)/time-m[1], vs=(dx*fz-dz*fx)/time;
    const hl=v.len*.5+.45, hw=v.wid*.5+.45;
    if (abs(va)<.0001 && abs(al)>hl || abs(vs)<.0001 && abs(side)>hw) continue;
    const ta=abs(va)<.0001 ? 0 : -al/va, ts=abs(vs)<.0001 ? 0 : -side/vs;
    const da=hl/abs(va), ds=hw/abs(vs), until=m[1]<.2 ? time : min(4,time);
    if (max(0,ta-da,ts-ds)<=min(until,ta+da,ts+ds)) return false;
  }
  a._np.speed=speed;
  return true;
}

// A curved corner kerb lets a pavement chain run on round the corner past
// the zebra's landing, so the crossing no longer starts at a chain end.
// Split the chain there: the main piece ends at the landing, the short
// corner piece keeps the turn onto the other street.
export function cutAtZebras(chs, bars) {
  if (!bars?.length) return;
  const n0 = chs.length;
  for (const b of bars) for (const dir of [-1, 1]) {
    const lx = b.x + dir * (b.w + 1) * b.ux, lz = b.z + dir * (b.w + 1) * b.uz;
    for (let k = 0; k < n0; k++) {
      const c = chs[k];
      if (c.c > 4 || c.trail || c.l < 14 || abs(c.x - lx) > c.l + 10 || abs(c.z - lz) > c.l + 10) continue;
      const P = c.p, n = P.length >> 1;
      let best = 1.5, bs = -1;
      for (let i = 0; i + 1 < n; i++) {
        const ax = P[2 * i], az = P[2 * i + 1], dx = P[2 * i + 2] - ax, dz = P[2 * i + 3] - az, L2 = dx * dx + dz * dz;
        if (!L2) continue;
        const t = max(0, min(1, ((lx - ax) * dx + (lz - az) * dz) / L2)), d = hypot(ax + dx * t - lx, az + dz * t - lz);
        if (d < best) { best = d; bs = c.u[i] + (c.u[i + 1] - c.u[i]) * t; }
      }
      // only a short corner piece past the landing, at either end
      if (bs < 0) continue;
      const e = bs < 7 ? 0 : c.l - bs < 7 ? 1 : -1, cut = e ? c.l - bs : bs;
      if (e < 0 || cut < 2.5 || c.l - cut < 10) continue;
      const stub = { ...c, ...piece(c, e ? bs : 0, e ? c.l : bs), n0: [], n1: [] };
      if (e) stub.y0 = c.y1; else stub.y1 = c.y0;
      Object.assign(c, piece(c, e ? 0 : bs, e ? bs : c.l));
      // Identity belongs to this cut only. Nearby decks can have identical XZ.
      c[e?'cut1':'cut0']=stub[e?'cut0':'cut1']={};
      chs.push(stub);
    }
  }
}
// the part of chain c between arc lengths s0 and s1
export function piece(c, s0, s1) {
  const P = c.p, n = P.length >> 1, pts = [], out = [];
  for (let i = 0; i < n; i++) pts.push([P[2 * i], P[2 * i + 1], c.u[i]]);
  const at = s => {
    let i = 0; while (i + 2 < n && pts[i + 1][2] < s) i++;
    const a = pts[i], b = pts[i + 1], t = (s - a[2]) / max(1e-6, b[2] - a[2]);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  out.push(at(s0));
  for (const q of pts) if (q[2] > s0 + .3 && q[2] < s1 - .3) out.push([q[0], q[1]]);
  out.push(at(s1));
  const p = [], u = [0];
  let l = 0;
  out.forEach((q, i) => { p.push(q[0], q[1]); if (i) u.push(l += hypot(q[0] - out[i - 1][0], q[1] - out[i - 1][1])); });
  const m = at((s0 + s1) / 2);
  return { p, u, l, x: m[0], z: m[1] };
}
