// The worker uses detail 2 for a whole approach. Only v in [0, 3.6]
// is the zebra. Beyond it are the stop bar and arrows. Surveyed paint is
// clipped to the asphalt and replaces some of the old pads by index only.
// Recover the walking axis from a live triangle under (u=0, v=1.8).
const {abs, ceil, hypot, max, min, round} = Math;
export function* paintedCrossings(pk) {
  const {idx, pos, uv, detail, col} = pk, out = [];
  if (!idx || !pos || !uv || !col || !detail || detail.indexOf(2) < 0) return out;
  const seen = new Map();
  for (let i=0; i<idx.length; i+=3) {
    if (!(i & 2047)) yield;
    const a=idx[i];
    if (detail[a] !== 2) continue;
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
    out.push(band);
  }
  return out;
}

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
  const at=(t,side)=>[x+dir*t*ux-side*uz,z+dir*t*uz+side*ux];
  // the run-on must be paved all the way (pad or pavement), never bare road
  const paved=(t,side)=>{ for (let k=w; k<t; k+=.2) if (sidewalk(...at(k,side),2)<=-1e8) return false; return true; };
  const sides=offset==null?[0,reach,-reach]:[offset*reach];
  for (const T of [[w+.1,w-.8,w-1.7],[w+.8,w+1.6,w+2.6,w+3.8]]) for (const side of sides) {
    for (const t of T) {
      const [px,pz]=at(t,side);
      if (sidewalk(px,pz)<=-1e8 || t>w+.5 && !paved(t,side)) continue;
      const ax=px+dir*.65*ux, az=pz+dir*.65*uz, y=sidewalk(ax,az);
      if (floorOk(ax,az,y) && sidewalk(ax+dir*.22*ux,az+dir*.22*uz)>-1e8)
        return [ax,az,y];
    }
  }
}

// Discrete height probes can miss a gap between a zebra and a kerb, or
// hit the stop marking in the same triangle. Clip the proposed segment
// to barycentric coordinates and the zebra's V range, then check the
// union of sidewalks and crossing spans. Only called when linking a net.
export function pavedSpan(cells,[x,z],[X,Z]) {
  const dx=X-x,dz=Z-z,spans=[];
  let lo,hi;
  function clip(a,b) {
    if(b>0)lo=max(lo,-a/b);
    else if(b<0)hi=min(hi,-a/b);
    else if(a<0)return false;
    return hi>lo;
  }
  for(const {p,s,uv,walk} of cells)for(let n=0;n<walk.length;n+=3) {
    const cross=walk[n+2]===2;
    if(cross && !uv)continue;
    for(let j=walk[n];j<walk[n+1];j+=3) {
      const a=s[j],b=s[j+1],c=s[j+2],bx=p[b]-p[a],bz=p[b+2]-p[a+2];
      const cx=p[c]-p[a],cz=p[c+2]-p[a+2],det=bx*cz-bz*cx;
      if(abs(det)<1e-8)continue;
      const u=x-p[a],v=z-p[a+2],q=(u*cz-v*cx)/det,dq=(dx*cz-dz*cx)/det;
      const r=(bx*v-bz*u)/det,dr=(bx*dz-bz*dx)/det;
      lo=0; hi=1;
      if(!clip(q+.00008,dq) || !clip(r+.00008,dr) || !clip(1.00008-q-r,-dq-dr))continue;
      if(cross) {
        const h=uv[a/3*2+1],i=uv[b/3*2+1]-h,k=uv[c/3*2+1]-h;
        const t=h+q*i+r*k,dt=dq*i+dr*k;
        if(!clip(t,dt) || !clip(3.6001-t,-dt))continue;
      }
      spans.push([lo,hi]);
    }
  }
  spans.sort((a,b)=>a[0]-b[0]);
  let last=0;
  for(const [lo,hi] of spans) {
    if(lo>last+1e-6)return false;
    last=max(last,hi);
    if(last>=1)return true;
  }
  return false;
}

// Only surveyed approaches checked in both directions against the traffic
// graph and street fixtures. Project the two pavement ends onto the
// zebra, take their mean lateral shift and set back 1.35 m from each
// kerb. Never extend the paint or use a general unmarked-road fallback.
const approaches=[
  // Yongsan, 37.5359619 126.9627956. Keep the adjacent fenced crossing out.
  {x:-1341.6,z:3388.2,w:9.4,depth:1.9,ux:.631,uz:.776,start:-11.1,end:10.25,shift:.456,inbound:1928}
];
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
  function nearest(a) {
    let best, spare, limit=16;
    for (let x=-1;x<=1;x++) for (let z=-1;z<=1;z++) {
      const ids=grid.get(key(a[0]+19*x,a[1]+19*z));
      if (!ids) continue;
      for (const i of ids) {
        const c=all[i];
        if (c.c>4) continue;
        for (let e=0;e<2;e++) {
          const k=e?c.p.length-2:0, px=c.p[k], pz=c.p[k+1], y=e?c.y1:c.y0;
          const d=hypot(px-a[0],pz-a[1]);
          if (d>=16 || d>=limit && (d>=(spare?.[2]??7) || edges.get(c)[e?'n1':'n0'].length)) continue;
          if (d>=limit && c===best[0] || !floorOk(px,pz,y) || !clear(a,[px,pz,y],false)) continue;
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
  function kerbLip(p,site) {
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
    const l=nearest(a)?.[0], r=nearest(b)?.[0];
    if (l?.[2]<=1.5 && r?.[2]<=1.5) add(l,r,a,b,{...p,site});
  }
  function connect(p) {
    if (p.w<2.5 || p.w>16.5 || p.depth<.85) return;
    const a=landing(p,-1,sidewalk,floorOk), b=a && landing(p,1,sidewalk,floorOk);
    if (!b) {
      for(const site of approaches) if(abs(site.x-p.x)<.02 && abs(site.z-p.z)<.02) kerbLip(p,site);
      return;
    }
    const ok=link(p,a,b);
    if(ok!==false)return;
    // If the centre hits a seam, try another parallel line inside
    // this same zebra. Both new landings must still be reachable.
    for(const offset of [.5,-.5,1,-1]) {
      const l=landing(p,-1,sidewalk,floorOk,offset),r=l && landing(p,1,sidewalk,floorOk,offset);
      if(r && link(p,l,r))return;
    }
  }
  function link(p,a,b) {
    // a landing past the paint's end (curved corner kerb) walks on over the
    // pad's run-on, so the crossing reaches that far
    const reachW=max(...[a,b].map(q=>abs((q[0]-p.x)*p.ux+(q[1]-p.z)*p.uz)-.6));
    if (reachW>p.w) p={...p,ext:reachW};
    if (hypot(a[0]-b[0],a[1]-b[1])>34 || !clear(a,b,p)) return;
    if(coll?.walkCells && !pavedSpan(coll.walkCells(a[0],a[1],b[0],b[1]),a,b))return false;
    const l=nearest(a), r=l && nearest(b);
    if (!r) return;
    add(l[0],r[0],a,b,p);
    if (l[1]) add(l[1],r[0],a,b,p);
    if (r[1]) add(l[0],r[1],a,b,p);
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
  function add(A,B,a,b,p) {
    if (A[0]===B[0]) return;
    const la=edges.get(A[0])[A[1]?'n1':'n0'], lb=edges.get(B[0])[B[1]?'n1':'n0'];
    const ia=la.findIndex(q=>q[0]===B[0] && q[1]===B[1]), ib=lb.findIndex(q=>q[0]===A[0] && q[1]===A[1]);
    if (la.length>=5 || lb.length>=5 || la[ia]?.[3] || p.site && (ia>=0 || ib>=0)) return;
    if (ia>=0) la.splice(ia,1);
    if (ib>=0) lb.splice(ib,1);
    const skipA=onApproach(A,a), skipB=onApproach(B,b);
    la.push([B[0],B[1],true,[a[0],a[1],b[0],b[1]],skipA,skipB,p]);
    lb.push([A[0],A[1],true,[b[0],b[1],a[0],a[1]],skipB,skipA,p]);
  }
  for (const n of nets) for (const p of n.bars || []) {
    yield;
    connect(p);
    const paired=index.join(p);
    if (paired) { yield; connect(paired); }
  }
}

// Only queried at the kerb. The first two seconds of the ordinary 21 s
// phase leave time for a brisk walk over a wide road. The all-axis phase
// lasts just 13 s. A junction without lights returns true for every probe.
export function crossingClear(a, traffic, go, mx,mz,dx,dz) {
  const d=hypot(dx,dz);
  const site=a._np?.via?.[6]?.site;
  if (site) {
    const light=traffic?.pedLight?.(mx,mz), edge=traffic?.graph?.edges?.[site.inbound];
    // Do not start on a flashing junction, a missing approach or
    // an unbound stop line while the local traffic tiles are loading.
    if (!light || !go || edge?.hd?.fallback==null || !(edge.sr>12) ||
        !edge.hd.zones?.length || light!==traffic.graph.lights[edge.el] ||
        go(mx,mz,-dz,dx,0,1)) return false;
  }
  const speed=max(a.spd,d/17), time=d/speed;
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
      chs.push(stub);
    }
  }
}
// the part of chain c between arc lengths s0 and s1
function piece(c, s0, s1) {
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
