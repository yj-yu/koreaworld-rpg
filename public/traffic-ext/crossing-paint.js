import {PLATFORM_WALKS} from '../structs/station-paint.js';

const {abs,hypot,min,sign}=Math;

// Bind the city and 3D match to the exact decimetre records in the
// worker. Orientation matters, even when two centres round to one point.
export function crossingKey([x,z,u,v,w,h]) {
  let key=2166136261;
  for(const n of [x,z,100*u,100*v,w,h])key=Math.imul(key^Math.round(10*n),16777619);
  return key>>>0;
}
export function overlap(a,b) {
  const dx=a.x-b.x,dz=a.z-b.z,d=abs(a.u*b.u+a.v*b.v),s=abs(a.u*b.v-a.v*b.u);
  return abs(dx*a.u+dz*a.v)<a.h+d*b.h+s*b.w &&
    abs(dx*a.v-dz*a.u)<a.w+d*b.w+s*b.h &&
    abs(dx*b.u+dz*b.v)<b.h+d*a.h+s*a.w &&
    abs(dx*b.v-dz*b.u)<b.w+d*a.w+s*a.h;
}
// The survey and the street mesh have different kerbs. Project the
// centre of the facility once onto one compatible ground approach.
// Carry both pedestrian bands in that same frame, preserving their
// measured depths and clear gap. Never stretch a short side crossing
// across a nearby arterial or across two unrelated roads.
export function fitRaised(hd,nearby) {
  const raised=[];
  outer:for(const group of hd.survey.raised) {
    const [x,z,u,v]=group[0],[X,Z]=group.at(-1);
    const a=(x+X)*.5,b=(z+Z)*.5;
    let road,U,V,w,c,d;
    for(const [A,B,C,D,half,dx,dz,id,kind,above] of nearby(a,b)) {
      if(above || !kind || kind>4 || half<2 || half>32)continue;
      const dot=dx*u+dz*v;
      if(abs(dot)<.94)continue;
      const s=(a-A)*dx+(b-B)*dz;
      if(s<-.02 || s>hypot(C-A,D-B)+.02)continue;
      const m=A+s*dx,n=B+s*dz;
      if(hypot(m-a,n-b)>min(3.5,.4*half+.6))continue;
      if(road!=null && id!==road)continue outer;
      if(group.some(([p,q,,,W,h])=>half<h || abs(W-half)>.65+.32*W ||
          abs((p-m)*dz-(q-n)*dx)+abs(W-half)>min(5,.48*W+1)))continue;
      road=id;
      U=sign(dot)*dx;V=sign(dot)*dz;
      w=half;c=m;d=n;
    }
    if(road==null)continue;
    const rows=[];
    for(const [p,q,,,,h] of group) {
      const t=(p-a)*u+(q-b)*v,s=rows.length?-1:1;
      const px=c+t*U,pz=d+t*V;
      // On a bend each centre must still hit the selected road.
      if(!nearby(px,pz).some(([A,B,C,D,,dx,dz,i])=>{
        if(i!==road || abs(dx*U+dz*V)<.994)return false;
        const L=(px-A)*dx+(pz-B)*dz;
        return L>=-.02 && L<=hypot(C-A,D-B)+.02 && abs((px-A)*dz-(pz-B)*dx)<.2;
      }))continue outer;
      rows.push([px,pz,s*U,s*V,w,h]);
    }
    raised.push(rows);
  }
  return {...hd,survey:{...hd.survey,raised}};
}

function avoidStops(avoid,stops,h) {
  for(const bar of stops||[]) {
    if(!bar)continue;
    const [x,z,X,Z]=bar,len=hypot(x-X,z-Z);
    if(len>1)avoid.push({x:(x+X)/2,z:(z+Z)/2,u:(z-Z)/len,v:(X-x)/len,w:len/2,h});
  }
}

// An X is one facility. The old, individually fitted bands stay in
// place if either side loses its ground or its survey signature.
export function diagonalStrips(hd,paint) {
  const rows=new Map(),used=new Set(),avoid=[];
  for(const row of hd.crossings.slice(0,1200))if(row?.length>=6)rows.set(crossingKey(row),row);
  for(const bump of hd.bumps||[])if(bump) {
    const [x,z,u,v,w,h]=bump;
    avoid.push({x,z,u,v,w,h});
  }
  avoidStops(avoid,hd.stops,.225);
  const blocked=group=>group.some(([x,z,u,v,w,h])=>avoid.some(q=>overlap({x,z,u,v,w,h},q)));
  for(const keys of hd.diagonals) {
    const pair=keys.map(k=>rows.get(k));
    if(pair.length!==2 || pair.some(a=>!a || used.has(a)))continue;
    const [a,b]=pair;
    if(hypot(a[0]-b[0],a[1]-b[1])>5 || abs(a[2]*b[2]+a[3]*b[3])>.69)continue;
    if(blocked(pair) || !paint(pair,true))continue;
    for(const a of pair)used.add(a);
    // An oblique double crossing needs four verified outlines and a
    // live X. Never relax alignment for an unrecognised road mouth.
    for(const [x,z,u,v] of hd.station?.skew||[]) {
      if(!keys.includes(x) || !keys.includes(z) || x===z || u===v ||
          ![x,z,u,v].every(k=>hd.survey?.outlines?.some(([id,p])=>id===k && p.length && p.length<=12)))continue;
      const arm=[rows.get(u),rows.get(v)];
      if(arm.some(a=>!a || used.has(a)) || blocked(arm))continue;
      if(paint(arm,false,true))for(const a of arm)used.add(a);
    }
  }
  return used;
}

// Leave the diagonal box clear of stripes without splitting the
// pedestrian route at its centre. The two signed distances to the
// other band produce the four edges of the shared outline.
export function outlineBox(out,a,b) {
  for(const [r,q] of [[a,b],[b,a]]) {
    r.ref=true;
    for(let i=r.start;i<r.end;i++) {
      out.col[3*i+1]=64+(out.pos[3*i]-q.x)*q.u+(out.pos[3*i+2]-q.z)*q.v;
      out.col[3*i+2]=q.h;
    }
  }
}

// A large crossing can leave short pieces of shader centreline between
// the crossing and the junction. Only four complete ground approaches
// can define this boundary. Take the inner band of a double crossing.
export function diagonalPerimeter([a,b],bands,lanes) {
  const x=(a.x+b.x)/2,z=(a.z+b.z)/2,arms=[];
  for(const q of bands) {
    if(q.ref || q.w<2 || q.lo>a.hi+.45 || q.hi<a.lo-.45)continue;
    const dx=q.x-x,dz=q.z-z,t=dx*q.u+dz*q.v,r=abs(t);
    if(r<6 || r>min(26,hypot(a.w,b.w)+6) || abs(dx*q.v-dz*q.u)>min(.7*q.w,3))continue;
    const u=sign(t)*q.u,v=sign(t)*q.v;
    const arm=arms.find(e=>e.u*u+e.v*v>.98);
    if(!arm)arms.push({u,v,r,q});
    else if(abs(arm.r-r)>6)return;
    else if(r<arm.r)Object.assign(arm,{u,v,r,q});
  }
  if(arms.length!==4 || !arms.every(({u,v})=>
      arms.some(e=>e.u*u+e.v*v<-.96) && arms.some(e=>abs(e.u*u+e.v*v)<.35)))return;
  // Never shorten a surveyed yellow or white lane that actually runs
  // into the junction. Turn guides have their own independent mesh.
  // A long segment may have both endpoints outside. Clip its entire
  // parameter interval against the four inward crossing edges.
  for(const row of lanes||[])if(row && (row[4]===501 || row[4]===503)) {
    const [X,Z,U,V]=row;
    let lo=0,hi=1;
    for(const e of arms) {
      const d=e.r-e.q.h-(X-x)*e.u-(Z-z)*e.v,s=(U-X)*e.u+(V-Z)*e.v;
      if(s>0)hi=Math.min(hi,d/s);
      else if(s<0)lo=Math.max(lo,d/s);
      else if(d<=0)hi=lo;
      if(hi<=lo)break;
    }
    if(hi>lo)return;
  }
  return arms.map(e=>e.q);
}

// City points can sit several metres closer to an X than the two B3
// bands on the same arm. Use the surveyed pair once both faces have
// reached the same level. A lone or offset band leaves the city fit.
export function outerPair(bands,before) {
  const {x,z,u,v,w,lo,hi}=bands[before];
  const matches=[];
  for(let i=0;i<before;i++) {
    const b=bands[i];
    if(b.ref || b.lo>hi+.45 || b.hi<lo-.45 || b.w<.55*w || b.w>1.6*w ||
        abs(b.u*u+b.v*v)<.97)continue;
    const dx=b.x-x,dz=b.z-z,t=dx*u+dz*v,s=dx*v-dz*u;
    if(t<0 || t>11 || abs(s)>min(.5*w,2.5))continue;
    for(const [T,S,h] of matches) {
      const gap=abs(T-t)-h-b.h;
      if(gap>=-.15 && gap<=.85 && abs(S-s)<1.5)return true;
    }
    matches.push([t,s,b.h]);
  }
  return false;
}

// A fallback can cross the middle of an X, or sit several metres
// inside an oblique approach. Retire it only when an ordinary band
// across that same arm has actually been drawn on the same level.
export function diagonalPads(pairs,bands,pads,remove,retire) {
  for(const [a,b] of pairs)for(const pad of pads) {
    if(remove.has(pad.i))continue;
    const {dx:u,dz:v,hw:w}=pad;
    const x=pad.x+1.8*u,z=pad.z+1.8*v,y=pad.y+1.8*pad.dy;
    const X=x-(a.x+b.x)/2,Z=z-(a.z+b.z)/2,s=X*u+Z*v;
    const box={x,z,u,v,w,h:1.8};
    if(abs(X*v-Z*u)>w || a.lo>y+.45 || a.hi<y-.45 ||
        !overlap(box,a) && !overlap(box,b))continue;
    const centre=hypot(X,Z)<2;
    // A surveyed mid-block pad is only displaced if the X replaced
    // its centre and the same arm is present on both sides.
    if(pad.len<3.61 && !centre)continue;
    let forward=false,back=false;
    for(const q of bands) {
      if(q.ref || q.lo>y+.5 || q.hi<y-.5 || q.w<.42*w || q.w>1.7*w)continue;
      const dx=q.x-x,dz=q.z-z,t=u*dx+v*dz;
      if(abs(t)>11.5 || abs(dx*v-dz*u)>min(.75*w,3.5) ||
          abs(u*q.u+v*q.v)<.81)continue;
      if(t>0 && s+t>=5)forward=true;
      if(t<0 && s+t<=-5)back=true;
    }
    if(centre ? forward && back : s>0 ? forward : back)retire(pad);
  }
}

// Raised B3 crossings are supplemental. A measured pedestrian band,
// a speed hump or a stop line on the same spot takes priority.
export function raisedStrips(hd,bands,reserved,paint) {
  const avoid=[];
  for(const [x,z,u,v,w,h] of hd.survey.guards||[])avoid.push({x,z,u,v,w,h});
  for(const bump of hd.bumps||[]) {
    if(!bump)continue;
    const [x,z,u,v,w,h]=bump;
    avoid.push({x,z,u,v,w,h});
  }
  avoidStops(avoid,hd.stops,.225);
  // A city crossing may span two raised half-road polygons. Reserve
  // both sides even when one of the pavement tiles is unavailable.
  for(const [x,z,u,v,w,h,split] of reserved||[])
    avoid.push({x,z,u,v,w,h:split?2*h+.2:h});
  outer:for(const group of hd.survey.raised) {
    let result=group;
    for(const [x,z,u,v,w,h] of group) {
      const a={x,z,u,v,w,h};
      if(avoid.some(q=>overlap(a,q)))continue outer;
      const hit=bands.find(q=>overlap(a,q));
      if(!hit)continue;
      // Fitting to the kerb can bring a corner of a raised zebra just
      // inside a diagonal. Shorten only the edge facing the X. Keep the
      // far edge fixed, with a 10 cm gap and at least 3 m of depth.
      if(!hit.ref || group.length!==1)continue outer;
      const s=sign((hit.x-x)*u+(hit.z-z)*v);
      for(const r of [.1,.15,.2,.25]) {
        if(h-r<1.5)break;
        const b={x:x-s*r*u,z:z-s*r*v,u,v,w,h:h-r+.1};
        if(bands.some(q=>overlap(b,q)))continue;
        result=[[b.x,b.z,u,v,w,h-r]];
        break;
      }
      if(result===group)continue outer;
    }
    paint(result);
  }
}

// A ramp can occupy the gap between the kerb and a junction estimate.
// Keep an independent crossing on a transverse approach. Suppress only
// an estimate sharing the confirmed roadway and the same ground level.
export function raisedPads(group,pads,remove) {
  const replace=[];
  for(const pad of pads) {
    if(remove.has(pad.i))continue;
    const {dx:u,dz:v,hw:w}=pad;
    const x=pad.x+1.8*u,z=pad.z+1.8*v,y=pad.y+1.8*pad.dy;
    for(const b of group) {
      if(b.lo>y+.5 || b.hi<y-.5 || !overlap({x,z,u,v,w,h:1.8},b))continue;
      const dot=abs(u*b.u+v*b.v);
      if(dot<(pad.len>4 ? .94 : .72) || abs((x-b.x)*v-(z-b.z)*u)>.47*min(b.w,w) ||
          abs(w-b.w)>1+.28*b.w)return;
      replace.push(pad);
      break;
    }
  }
  return replace;
}

// B3 bicycle crossings (534) run beside a specific pedestrian band
// (5321). Snap to its heading only after that band reached the mesh.
// An unplaced band, changed road or moved crossing leaves no red trace.
export function cycleStrips(hd,bands,paint) {
  const avoid=bands.slice();
  avoidStops(avoid,hd.stops,.25);
  for(const [x,z,U,V,w,h,X,Z] of hd.survey.bikes) {
    const b=bands.find(a=>hypot(X-a.x,Z-a.z)<.14);
    if(!b || abs(w-b.w)>1.3+.23*w || abs(U*b.u+V*b.v)<.995)continue;
    const {u,v}=b,dx=x-b.x,dz=z-b.z,t=u*dx+v*dz;
    if(abs(t)<.1 || abs(abs(t)-h-b.h)>.77 || abs(v*dx-u*dz)>min(2.2,.3*w))continue;
    // The fitted rectangles may overlap slightly on a skew kerb.
    // Trim only the inner edge. Do not move the surveyed outer edge.
    const depth=min(h,(abs(t)+h-b.h-.04)/2);
    if(depth<.4 || depth<h*.7)continue;
    const pad=sign(t)*(h-depth);
    const a={x:x+pad*u,z:z+pad*v,u,v,w,h:depth};
    // Where the pedestrian band was drawn out to our kerbs, this one runs beside it over the same length.
    const s=t+pad,wide=b.fit && {...a,x:b.fit.x+s*u,z:b.fit.z+s*v,w:b.fit.w};
    for(const q of wide?[wide,a]:[a])if(!avoid.some(r=>overlap(q,r)) && paint(q.x,q.z,u,v,q.w,depth,b)) {
      avoid.push(q);
      break;
    }
  }
}

// At an outward T the worker can infer two crossings of the avenue
// facing away from the node. Retire only the matched pair of long
// estimates unless a registered side crossing reached this same deck.
export function streetPads(approaches,pads,remove,retire,bands) {
  for(const {x,z,u,v,side,first,next,lo,hi,nearest,y,keep,mark} of approaches) {
    if(!first || !next)continue;
    const fitted=lo<=-3 && hi>=3 && nearest<=4;
    const band=mark && bands?.find(b=>hypot(b.x-mark[0],b.z-mark[1])<.05 && abs(u*b.u+v*b.v)<.53);
    if(!band && (keep || mark || !fitted))continue;
    const pair=[];
    for(const pad of pads) {
      const {dx,dz,hw}=pad,dot=dx*u+dz*v;
      if(remove.has(pad.i) || abs(dot)<.95)continue;
      const X=pad.x+1.8*dx-x,Z=pad.z+1.8*dz-z,t=X*u+Z*v,s=Z*u-X*v;
      const h=pad.y+1.8*pad.dy;
      if(abs(t)>12 || abs(s)>hw+1 || fitted && abs(h-y)>.75+.06*abs(t))continue;
      if(band) {
        // Inferred pads begin 6 m from the T. The 3.6 m SXWK mark
        // can also snap to the T if the arm is too narrow for SXWK.
        if(h<band.lo-.6 || h>band.hi+.6 || abs(s)>.7 || abs(dot)<.985 ||
            abs(hw-(t>0?next:first).w/2)>.4)continue;
        const inferred=pad.len>=6 && abs(t*dot-7.8)<.3;
        if(fitted && (inferred || side?.w<6 && abs(pad.len-3.6)<.02 && abs(t)<1.25))retire(pad);
        if(fitted || !inferred)continue;
      }
      if(pad.len<6) {
        pair.length=0;
        break;
      }
      const end=+(t>0);
      if(abs(s)>1.5 || t*dot<5 || abs(t)>11 || abs(hw-(end?next:first).w/2)>1.8)continue;
      if(pair[end]) {
        pair.length=0;
        break;
      }
      pair[end]=pad;
    }
    if(pair[0] && pair[1])for(const pad of pair)retire(pad);
  }
}

// A central bus stop often has a side street beside it. Mapped street
// ends and the sidewalk stream can both infer extra crosswalks there.
// Require two registered crossings at the platform and a pair of bands
// projected onto the road. Perpendicular side streets keep their pads.
export function platformPads({survey:{platforms},crossings},bands,pads,remove,retire) {
  for(const {profile:p} of platforms)for(const end of [0,p.length-1]) {
    const [x,z]=p[end],ref=PLATFORM_WALKS[Math.round(x)+','+Math.round(z)];
    if(!ref)continue;
    const [X,Z]=p[p.length-1-end],l=hypot(X-x,Z-z),u=(X-x)/l,v=(Z-z)/l;
    // Refuse a stale four-band match, including a missing neighbour.
    if(![0,2,4,6].every(i=>crossings?.some(c=>c && hypot(c[0]-ref[i],c[1]-ref[i+1])<.15 &&
        abs(c[2]*u+c[3]*v)>.94)))continue;
    const at=i=>bands.find(b=>hypot(b.x-ref[i],b.z-ref[i+1])<.15 && abs(u*b.u+v*b.v)>.94);
    const pair=i=>{
      const a=at(i),b=at(i+2);
      return a && b && a.lo<b.hi+.35 && b.lo<a.hi+.35 && a;
    };
    const left=pair(0),right=pair(4);
    if(!left && !right)continue;
    for(const pad of pads) {
      const {dx,dz,hw,i}=pad;
      if(hw<3.2 || remove.has(i) || abs(dx*u+dz*v)<.955)continue;
      const a=pad.x+dx*1.8,b=pad.z+dz*1.8;
      const t=(a-x)*u+(b-z)*v,s=(b-z)*u-(a-x)*v;
      if(t< -25 || t>min(l*.73,60) || abs(s)>18)continue;
      const arm=s>0?right:left;
      // Only the side of the platform itself can be missing from the
      // current mesh because the road ends in a neighbouring tile.
      if(!arm) {
        const away=i=>Math.floor(a/500)!==Math.floor(ref[i]/500) || Math.floor(b/500)!==Math.floor(ref[i+1]/500);
        const j=s>0?4:0;
        if(t<8 || abs(s)>hw+2 || !away(j) || !away(j+2))continue;
      }
      const q=arm || left || right,d=hypot(a-q.x,b-q.z);
      const y=pad.y+pad.dy*1.8;
      if(abs(y-(q.lo+q.hi)*.5)>min(2.5,.5+.07*d))continue;
      let keep=false;
      for(let j=8;j<ref.length;j+=2) {
        const vx=ref[j]-a,vz=ref[j+1]-b;
        if(hypot(vx,vz)<12 && !bands.some(c=>hypot(c.x-ref[j],c.z-ref[j+1])<5.5 &&
            abs(dx*c.u+dz*c.v)<.35 && abs(c.lo-y)<1))keep=true;
      }
      if(!keep)retire(pad);
    }
  }
}
