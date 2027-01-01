// Grand People's Study House. The footprint follows OSM w594224301.
// The crest height is from the Academy of Korean Studies, E0046889.
// Proportions use the east and north elevations in Commons 31660383,
// 23782728, 42597235, 131748949, 99516253, 99516254 and 21033223.
// The west elevation, interior setbacks and individual risers are estimates.
import { PI, TAU, TEX, sin, cos, mix, tint } from './model-kit.mjs';

const sides=[-1,1], granite=0xc9c5bc, ash=0xb4b2ac, stone=0xe3ddcf;
const rail=0xfffcf2, ivory=0xf2ecde, joint=0x8f8d87, recess=0x495565;
const jade=0x478d86, rim=0x245c5b, crest=0x304d4c, clay=0xd19a7d;
const floor=2.24, gallery=5;
const up=([x,y,z],h)=>[x,y+h,z];

// Reuse only the plain lamp strip at the bottom of the capital atlas cell.
// Lamp colour comes from the same night map as the other riverfront buildings.
const lamp=[[.4,.22],[.47,.22],[.47,.77],[.4,.77]];
function light(m,x,z,w,y,t,c) {
  const a=x-w/2,b=x+w/2;
  m.face([a,y,z],[b,y,z],[b,t,z],[a,t,z],c,TEX.flame,lamp);
}

function front(m,x,z,w,y,t,c,tex=0,cols=1,rows=1) {
  const a=x-w/2,b=x+w/2;
  m.wall([a,y,z],[b,y,z],[a,t,z],[b,t,z],c,tex,cols,rows);
}
function slab(m,x,z,w,d,y,c,tex=0,bay=2) {
  const a=x-w/2,b=x+w/2,u=z+d/2,v=z-d/2;
  m.wall([a,y,u],[b,y,u],[a,y,v],[b,y,v],c,tex,w/bay,d/bay);
}
// The ends of a shaft are bedded in the crossbeams.
function pier(m,x,z,w,d,y,t,c,stonework=false) {
  const a=x-w/2,b=x+w/2,u=z+d/2,v=z-d/2;
  front(m,x,u,w,y,t,c,stonework?TEX.stone:0,1,7);
  for(const q of [a,b])m.face([q,y,u],[q,y,v],[q,t,v],[q,t,u],tint(c,.96));
  front(m,x,v,w,y,t,c);
}

function crestTip(m,x,y,z,r) {
  const direction=Math.sign(x),a=x-direction*r*.51,b=x+direction*r*.32;
  const p=[[a,y-.18],[b,y-.18],[b+direction*.2*r,y+r*.81],[a+direction*.06*r,y+r]];
  for(let i=0;i<4;i++){
    const [u,v]=p[i],[s,t]=p[(i+1)%4];
    m.face([u,v,z-r*.25],[s,t,z-r*.25],[s,t,z+r*.25],[u,v,z+r*.25],crest);
  }
  for(const side of sides)m.face(...p.map(([u,v])=>[u,v,z+side*r*.25]),rim);
}

// The shorter end slope stops at the foot of a triangular gable. Its
// perimeter shares vertices with the sweeping hip and the steeper upper roof.
function roof(m,x,z,angle,w,d,y,h,neck=.59) {
  const a=w/2,b=d/2,large=h>10,cut=.43;
  const small=h<5.5,n=m.near?(large?12:small?4:8):4;
  const levels=!m.near||small?[0,cut,1]:large?[0,.19,cut,.7,1]:[0,cut,.7,1];
  const cap=large?.62:.38,lip=large?.83:.61,soffit=y-lip-.49;
  function point(side,end,u,f) {
    const out=Math.abs(u),k=Math.min(1,f/cut);
    const span=a*(1-k*(1-neck)),run=b*(1-f);
    const r=h*(.44*f+.56*f*f)+h*(.185*(1-f)**2+.058*f*f)*out**4;
    return end?[side*span,y+r,run*u]:[span*u,y+r,side*run];
  }
  function roll(l,q) {
    const lit=!small && (large || l[1]>y+h*.83);
    m.face(l,q,up(q,cap),up(l,cap),stone,lit?TEX.flame:0,lamp);
    if(!m.near || small)return;
    m.face(up(l,cap),up(q,cap),up(q,cap*1.47),up(l,cap*1.47),crest);
  }
  function gable(side,p) {
    const left=p(-1,cut),right=p(1,cut),top=point(1,false,side,1);
    const low=p(0,cut),mid=up(low,h*.232);
    if(!m.near || small) {
      m.tri(left,right,top,small?rim:clay);
      m.tri(right,left,low,small?crest:0xbc8a6f);
    }else{
      const inset=([x,y,z],d)=>[x+d*side,y,z];
      const uv=([x,t,z])=>[.5+z/(2*b),.12+(t-low[1])/h];
      const panel=(a,b)=>m.tri(a,b,mid,clay,TEX.stone,[uv(a),uv(b),uv(mid)]);
      for(let i=0;i<n;i++)panel(p(i*2/n-1,cut),p((i+1)*2/n-1,cut));
      for(const dir of sides)for(let j=levels.indexOf(cut);j<levels.length-1;j++) {
        const l=point(dir,false,side,levels[j]),q=point(dir,false,side,levels[j+1]);
        panel(l,q);
        const band=(h1,h2,c)=>m.face(...[up(l,h1),up(q,h1),up(q,h2),up(l,h2)].map(v=>inset(v,.066)),c);
        band(.04,-.54,ivory);
        band(-.54,-.82,0x84665c);
      }
      const [u,t,v]=mid;
      const diamond=(depth,size,c)=>{
        const point=(a,b)=>[u+depth*side,t+b*h*size,v+a*h*size];
        m.face(point(-1.36,0),point(0,1),point(1.36,0),point(0,-1),c);
      };
      diamond(.08,.092,ivory);
      diamond(.12,.068,0xa57259);
      diamond(.16,.041,stone);
    }
    if(large || (m.near && !small))crestTip(m,top[0],top[1]+cap,0,h*.125);
  }
  m.frame(x,z,angle,()=>{
    if(m.near)slab(m,0,0,w*.78,d*.78,soffit,0xa59b87);
    for(const side of sides)for(const end of [false,true]){
      const p=(u,f)=>point(side,end,u,f);
      const last=end?levels.indexOf(cut):levels.length-1;
      for(let i=0;i<n;i++){
        const u=i*2/n-1,v=(i+1)*2/n-1,A=p(u,0),B=p(v,0);
        m.face(A,B,up(B,-lip),up(A,-lip),m.near?ivory:0xcad5c9);
        if(m.near) {
          const inside=([u,t,v])=>[u*.78,soffit,v*.78];
          const C=inside(B),D=inside(A);
          m.face(up(A,-lip),up(B,-lip),C,D,0x918777);
          if(!small) {
            m.face(up(A,.18),up(B,.18),A,B,rim);
            const count=large?5:end?4:3;
            for(let j=0;j<count;j++) {
              const s=(j+.47)/count;
              const l=up(mix(A,B,s),-lip-.054),q=up(mix(D,C,s),-.054);
              const shift=([x,y,z])=>end?[x,y,z+.2]:[x+.2,y,z];
              m.face(l,q,shift(q),shift(l),0xe0d5c3);
            }
          }
        }
        for(let j=0;j<last;j++){
          const f=levels[j],r=levels[j+1];
          const l=p(u,f),q=p(v,f),s=p(u,r),t=p(v,r);
          const cols=Math.min(1,(end?d:w)/(n*3.8));
          const rows=Math.min(1,(r-f)*b/4.4);
          m.face(l,q,t,s,tint(jade,.97+.13*f),m.near?TEX.tile:0,[[0,0],[cols,0],[cols,rows],[0,rows]]);
        }
        if(!end && side===1)roll(p(u,1),p(v,1));
      }
      if(end)gable(side,p);
      else if(m.near && !small)for(const sign of sides)for(let j=0;j<last;j++)
        roll(p(sign,levels[j]),p(sign,levels[j+1]));
    }
  });
}

// Half of the stepped podium in facade coordinates. The two clock wings
// stand forward of the entrance. The axial west room extends beyond them.
const half=[[20,78],[20,72.4],[37.2,72.4],[37.2,82.6],[42.6,82.6],
  [42.6,87],[65.4,87],[65.4,82.6],[70.8,82.6],[70.8,51],[64,51],
  [64,28],[71.4,28],[71.4,21.6],[76.8,21.6],[76.8,-24],
  [71.4,-24],[71.4,-32.4],[64,-32.4],[64,-50.4],[70.8,-50.4],
  [70.8,-79.6],[65.4,-79.6],[65.4,-86],[42.6,-86],[42.6,-79.6],
  [36.6,-79.6],[36.6,-76.6],[23,-76.6],[23,-96]];
const outline=[...half,...half.map(([x,z])=>[-x,z]).reverse()];
function direction([x,z],[u,v]) {return [Math.sign(u-x),Math.sign(v-z)];}
function inset(distance) {
  const n=outline.length;
  return outline.map(([x,z],i)=>{
    const [a,b]=direction(outline[(i+n-1)%n],outline[i]);
    const [c,d]=direction(outline[i],outline[(i+1)%n]);
    return [x+distance*(b+d),z-distance*(a+c)];
  });
}
function edges(path,fn) {
  path.forEach(([a,b],i)=>{
    const [c,d]=path[(i+1)%path.length];
    const [u,v]=path[(i+path.length-1)%path.length];
    // On an inside corner the returning colonnade shares the last shaft.
    const join=(a-u)*(d-b)>(b-v)*(c-a)?Math.hypot(a-u,b-v):0;
    fn((a+c)/2,(b+d)/2,Math.hypot(c-a,d-b),Math.atan2(d-b,c-a),i,join);
  });
}
function cuts(p,z) {
  const xs=[];
  edges(p,(x,v,w,angle)=>{if(Math.abs(sin(angle))>.5 && Math.abs(z-v)<w/2)xs.push(x);});
  return xs.sort((a,b)=>a-b);
}

// Split the stone floor into exact rectangles. This keeps the inner wall
// solid and the narrow returns, outside columns and stair landings walkable.
function podium(m,outer,inner) {
  const sections=[...new Set([...outer,...inner].map(p=>p[1]))].sort((a,b)=>a-b);
  for(let j=1;j<sections.length;j++){
    const lo=sections[j-1],hi=sections[j],z=(lo+hi)/2,d=hi-lo;
    const a=cuts(outer,z),b=cuts(inner,z);
    const xs=[...new Set([...a,...b])].sort((a,b)=>a-b);
    for(let k=1;k<xs.length;k++) {
      const left=xs[k-1],right=xs[k],x=(left+right)/2,w=right-left;
      if(a.filter(t=>t<x).length%2===0)continue;
      if(b.filter(t=>t<x).length%2)m.rect(x,z,w,d,24.8);
      else {
        m.tread(x,z,w,d,floor);
        slab(m,x,z,w,d,floor,0xd3d1cd,m.near?TEX.paving:0,1.72);
      }
    }
  }
}

function railing(m,x,z,w,y,base=false) {
  const h=base?.97:.88;
  if(!m.near){
    front(m,x,z,w,y,y+h*.75,ivory);
    return;
  }
  const c=base?stone:rail,n=Math.max(1,Math.round(w/(base?3.2:4.7)));
  if(base) {
    m.box(x,z,w,.4,y,y+.24,granite);
    m.box(x,z,w,.32,y+.65,y+.86,c);
    m.rect(x,z,w,.36,y+h);
  }else{
    front(m,x,z,w,y,y+.2,c);
    front(m,x,z,w,y+.55,y+.76,c);
  }
  for(let i=0;i<n;i++){
    const u=x+(i+.5)*w/n-w/2;
    if(base) {
      pier(m,u,z,.33,.45,y,y+h,c);
      slab(m,u,z,.33,.45,y+h,ivory);
    }else front(m,u,z+.04,.27,y-.12,y+h,c);
  }
}

function stair(m,w) {
  const base=.16;
  // Five upper steps, then a landing and eight further falls to grade.
  const depths=[.4,.4,.4,.4,.4,1.38,.4,.4,.4,.4,.4,.4,.4];
  let v=0;
  const count=depths.length,dh=(floor-base)/count;
  const rails=[];
  for(const [i,d]of depths.entries()) {
    const y=Math.round(100*(floor-(i+1)*dh))/100;
    const z=v+d/2;
    slab(m,0,z,w,d,y,i===5?0xd9d5ca:granite,m.near?TEX.paving:0,1.84);
    front(m,0,v,w,y,y+dh,ash);
    m.tread(0,z,w,d,y);
    rails.push([v,y+.55]);
    v+=d;
  }
  rails.push([v,base+.55]);
  front(m,0,v,w,-1.8,base,ash);
  for(const sign of sides) {
    const x=sign*(w/2-.22);
    for(const [a,b] of [[0,5],[5,6],[6,count]]) {
      const [u,h]=rails[a],[v,t]=rails[b];
      const A=[x,h,u],B=[x,t,v];
      m.beam(A,B,.39,stone);
      for(const d of [-.20,.20]) {
        m.face([x+d,-1,u],[x+d,-1,v],[x+d,t,v],[x+d,h,u],ash);
      }
      m.rect(x,(u+v)/2,.46,v-u,h+.2);
    }
    for(const j of [0,5,6,count]){
      const [z,y]=rails[j];
      m.box(x,z,.54,.54,-1.55,y+.27,granite);
      m.rect(x,z,.54,.54,y+.27);
    }
  }
}

// Arched recess with a vaulted reveal, a chamfered outer ring and two leaves.
function arch(m,w) {
  const r=2.46,t=r+.47,spring=7.27,n=m.near?14:6;
  const q=(i,d,z)=>[-d*cos(PI*i/n),spring+d*sin(PI*i/n),z];
  const door=-.68;
  slab(m,0,door/2,r*2,-door,floor,granite);
  for(const sign of sides) {
    front(m,sign*(w/2+t)/2,0,w/2-t,floor,11.9,granite,TEX.stone,2,7);
    front(m,sign*(t+r)/2,.12,t-r,floor,spring,ivory);
    if(m.near) {
      // Narrow slatted panels behind the arch piers.
      const span=w/2-4.86,u=sign*(w/2-span/2);
      front(m,u,.06,span-.24,floor,10.85,joint);
      front(m,u,.08,span-.52,floor+.32,10.52,0xbcbdb5,TEX.stone,1,8);
      for(let i=0;i<7;i++)front(m,u,.12,span-.64,3.34+i,3.41+i,0x888e8b);
    }
    m.face([sign*r,floor,door],[sign*r,floor,.12],[sign*r,spring,.12],[sign*r,spring,door],joint);
  }
  front(m,0,door,r*2,floor,spring,0x576577,TEX.glass,4,2);
  for(let i=0;i<n;i++) {
    const a=q(i,t,.12),b=q(i+1,t,.12),c=q(i+1,r,.12),d=q(i,r,.12);
    m.face(a,b,c,d,i%2?ivory:stone);
    m.face(a,b,[b[0],11.9,0],[a[0],11.9,0],granite);
    m.face(d,c,q(i+1,r,door),q(i,r,door),joint);
    m.tri(q(i,r,door),q(i+1,r,door),[0,spring,door],0x425060);
    if(m.near && i%2===0)m.beam([0,spring,door+.06],q(i,r,door+.06),.06,ash);
  }
  if(m.near) {
    front(m,0,door+.08,2*r,spring-.22,spring+.02,stone);
    for(const x of [-1.2,0,1.2])front(m,x,door+.06,.12,floor,spring,granite);
    m.rect(0,door/2+.10,w,-door+.2,11.9);
  }
}

function lozenge(m,x,y,z,w,h,c) {
  m.face([x-w,y,z],[x,y-h,z],[x+w,y,z],[x,y+h,z],c);
}
function panel(m,x,y,z,s) {
  front(m,x,z,1.36*s,y-.83*s,y+.83*s,joint);
  front(m,x,z+.04,1.24*s,y-.76*s,y+.76*s,ivory);
  lozenge(m,x,y,z+.08,.44*s,.63*s,0x988e7b);
  lozenge(m,x,y,z+.12,.32*s,.5*s,stone);
  lozenge(m,x,y,z+.16,.18*s,.23*s,0xb2a894);
  for(const dir of sides)for(const sign of sides)
    lozenge(m,x+dir*.42*s,y+sign*.52*s,z+.08,.09*s,.13*s,0xa4a08d);
}

function doors(m,w,main) {
  const width=main?21.68:10.6,h=main?7.36:7.94,count=main?5:3;
  front(m,0,0,w,floor,11.9,ash,TEX.stone,Math.round(w/3),10);
  for(let i=0;i<count;i++) {
    const x=main?[-8.84,-4.84,0,4.84,8.84][i]:width*((i+.5)/count-.5);
    const u=main?(i===2?4.34:2.74):width/count-1.22;
    front(m,x,.08,u+.56,floor,h+.42,joint);
    front(m,x,.16,u,floor,h,0x64798a,TEX.glass,4,2);
    if(!m.near)continue;
    front(m,x,.18,u,h-1.67,h-1.13,0x92a2a3);
    lozenge(m,x,h-1.4,.22,.65,.21,0xc5b79c);
    lozenge(m,x,h-1.4,.26,.46,.13,0x6f7676);
    for(const sign of sides) {
      front(m,x+sign*u/2,.20,.12,floor,h+.07,stone);
      front(m,x+sign*.18,.24,.08,floor+.6,floor+1.48,0xe9d6a9);
    }
    front(m,x,.2,.12,floor,h-1.64,stone);
    front(m,x,.21,u,floor,floor+.18,granite);
    for(const side of sides){
      const a=x+side*.24*u;
      front(m,a,.2,.052,h-1.12,h,stone);
      front(m,a,.2,.052,floor+.16,h-1.68,0xb5c2c7);
      lozenge(m,a,h-1.4,.23,.23,.11,0xc5b79c);
    }
  }
  if(!m.near)return;
  for(const sign of sides) {
    const x=sign*(width+w)/4;
    // Fluted stone panels on either side of the entrance.
    m.box(x,.22,2.82,.5,floor,10.14,stone);
    front(m,x,.50,2.16,floor+.26,9.8,ash,TEX.stone,1,9);
    panel(m,x,5.7,.54,1);
    for(const dir of sides)for(let i=0;i<10;i++){
      lozenge(m,x+dir*1.22,2.95+i*.67,.52,.116,.22,joint);
    }
    m.rect(x,.22,2.84,.56,10.14);
  }
}

function ground(m,w,arched,entry,join) {
  const n=Math.max(1,Math.round(w/4.85));
  if(arched)arch(m,w);
  else if(entry)doors(m,w,entry==='east');
  else if(w<=6.6)front(m,0,0,w,floor,11.9,ash,TEX.stone,2,10);
  else {
    front(m,0,0,w,floor,10.39,stone,TEX.office,n,2);
    front(m,0,0,w,10.39,11.9,ash,TEX.stone,n,2);
  }
  if(!m.near || w<6.2)return;
  // Keep a clear continuous walkway between the shafts and the stone rail.
  const count=arched?2:entry?6:n+1;
  for(let i=0;i<count;i++){
    if(!i && !arched && !entry && join>=6.2)continue;
    const x=arched?(i?1:-1)*4.22:
      entry==='east'?[-10.84,-6.84,-2.84,2.84,6.84,10.84][i]:
      entry?[-10.6,-5.3,-1.76,1.76,5.3,10.6][i]:(i/(count-1)-.5)*(w-2.74);
    const z=1.37,r=arched?1.37:1.08;
    pier(m,x,z,r,r,floor,11.88,stone,true);
    if(arched)light(m,x,z+r/2+.04,.32,floor+.54,10.18,stone);
    for(const d of [floor,10.83])m.box(x,z,r+.28,r+.28,d,d+.45,d===floor?ash:stone);
    m.rect(x,z,r+.28,r+.28,11.9);
  }
  m.box(0,1.31,w-.24,1,10.94,11.9,granite);
}

function dial(m) {
  const y=21.88,ink=0x26323b;
  m.box(0,-.43,4.56,.82,y-2.24,y+2.24,0xb5aa97);
  front(m,0,0,4.24,y-2.12,y+2.12,ink);
  light(m,0,.02,3.92,y-1.96,y+1.96,0xffffff);
  if(!m.near)return;
  // Both dials face the square. The clock hands are driven by game time.
  for(let i=0;i<60;i++) {
    const a=i*TAU/60,c=cos(a),s=sin(a),h=i%5?.09:.24,w=i%5?.022:.061;
    const p=(r,d)=>[r*s+d*c,y+r*c-d*s,.04];
    m.face(p(1.76,-w),p(1.76,w),p(1.76-h,w),p(1.76-h,-w),ink);
  }
  front(m,0,.18,.2,y-.1,y+.1,ink);
}

function canopy(m) {
  // This low hood covers the doors only, below the continuous upper fascia.
  m.box(0,75.9,33.6,7.4,6.32,7.46,ivory);
  m.box(0,75.9,33.92,7.62,7.41,7.77,stone);
  if(!m.near)return;
  m.box(0,75.9,33.86,7.56,6.42,6.55,granite);
  for(const x of [-12.75,12.75]){
    pier(m,x,76.04,2.54,1.38,floor,6.33,0xbebeb8);
    m.box(x,76.04,2.8,1.65,floor,floor+.26,ash);
    front(m,x,76.76,2.41,floor+.3,6.24,0xc9c9c9,TEX.stone,2,4);
    panel(m,x,4.52,76.8,.81);
    for(const dir of sides)front(m,x+dir*1.02,76.8,.14,floor+.3,6.24,ivory);
    m.rect(x,76.04,2.8,1.88,6.34);
  }
  for(let i=-3;i<=3;i++){
    m.box(i*4.8,76.2,.16,6.6,6.18,6.34,ash);
    if(i===3)continue;
    m.disc((i+.5)*4.8,76.96,.19,6.02,6.34,0x494b4c,8);
    const x=(i+.5)*4.8;
    m.disc(x,76.96,.16,5.97,6.03,rail,8);
    m.face([x-.11,5.94,76.85],[x+.11,5.94,76.85],[x+.11,5.94,77.07],[x-.11,5.94,77.07],rail,TEX.flame,lamp);
  }
  for(const sign of sides) {
    const x=sign*17.14;
    m.box(x,76.16,1.72,1.59,floor,floor+.36,ash);
    m.ring(x,76.16,.73,.7,floor+.35,1,.96,floor+1,stone,10,0x705943);
    m.ring(x,76.16,.95,.91,floor+.91,1.02,.98,floor+1.04,granite,10,null);
    m.rect(x,76.16,2,1.96,floor+2.63);
    m.disc(x,76.16,.11,floor+1,floor+1.94,0x665541,6);
    m.ring(x,76.16,.53,.5,floor+1.37,.68,.65,floor+1.92,0x3a5b3b,8,null);
    m.ring(x,76.16,.68,.65,floor+1.92,.12,.13,floor+2.61,0x446845,8);
  }
}

function planting(m,side) {
  const x=side*28.28,z=78.65;
  // Evergreen clipped bushes in the recess between the steps and wings.
  m.box(x,z,12.48,2.04,-.94,.22,granite,0,3,3,0x647347);
  m.rect(x,z,12.48,2.04,2.16);
  for(let i=-2;i<=2;i++) {
    const u=x+i*2.51,q=.8-.06*Math.abs(i),h=i===side?1.92:.98+i*.09;
    m.ring(u,z,q*.73,q*.73,.21,q,q,.24+h*.54,0x32512e,8,null);
    m.ring(u,z,q,q,.24+h*.54,q*.59,q*.59,.24+h*.92,0x3b603b,8,null);
    m.ring(u,z,q*.59,q*.59,.24+h*.92,q*.33,q*.33,.24+h,0x476b41,8);
  }
}

function baseStoreys(m) {
  const walls=inset(gallery),rooms=inset(3.7),terrace=inset(1.7);
  podium(m,outline,walls);
  edges(outline,(x,z,w,angle,i)=>{
    const axis=Math.abs(x)<.1 || (Math.abs(z)<2 && Math.abs(x)>76);
    const east=axis&&z>0;
    const width=east?32.4:14;
    const clearance=axis?width:0;
    m.frame(x,z,angle,()=>{
      if(axis)stair(m,width);
      const leaf=(w-clearance)/(axis?2:1);
      for(const side of (axis?sides:[0])) {
        const u=side*(w-leaf)/2;
        front(m,u,0,leaf,-2.5,floor-.31,ash,m.near?TEX.stone:0,leaf/2,7);
        front(m,u,0,leaf,floor-.31,floor,granite);
        railing(m,u,-.23,leaf,floor,true);
      }
      front(m,0,0,w,11.84,12.16,ash);
      front(m,0,0,w,12.16,13.96,rail);
      if(m.near){
        front(m,0,.03,w,12.36,12.46,joint);
        front(m,0,.04,w,13.8,13.96,stone);
      }
    });
    const j=(i+1)%outline.length;
    const p=([x,z],h)=>[x,h,z];
    const strip=(a,b,y,c)=>m.face(p(a[i],y),p(a[j],y),p(b[j],y),p(b[i],y),c);
    strip(outline,walls,11.84,0xb4afa6);
    strip(outline,rooms,13.96,0xd3d0c5);
    strip(terrace,rooms,18.14,0xc6bfb6);
    strip(terrace,rooms,18.98,stone);
  });
  edges(walls,(x,z,w,angle,i,join)=>{
    const archway=(Math.abs(x)===54 && Math.abs(z)>=81) || (Math.abs(x)>65 && Math.abs(z)>61 && w>15);
    const east=Math.abs(x)<.1 && z>65;
    const secondary=Math.abs(x)<.1 && z< -88 || Math.abs(z)<2 && Math.abs(x)>70;
    const entry=east?'east':secondary?'side':null;
    m.frame(x,z,angle,()=>ground(m,w,archway,entry,join));
  });
  edges(rooms,(x,z,w,angle,idx,join)=>{
    const n=Math.max(1,Math.round(w/4.65));
    const medallion=Math.abs(x)>66 && Math.abs(z)>60 && w>15;
    m.frame(x,z,angle,()=>{
      front(m,0,0,w,13.96,24.24,0xd5cfc2,TEX.office,n,2);
      front(m,0,0,w,24.24,25.58,stone,TEX.stone,n,1);
      if(!m.near)return;
      if(medallion) {
        m.box(0,.83,4.12,1.65,19.01,24.05,0xd8c6ab);
        panel(m,0,21.72,1.73,2.22);
      }
      if(w>5.8)for(let i=0;i<=n;i++){
        if(!i && join>5.8)continue;
        const u=(i/n-.5)*(w-.84);
        pier(m,u,.42,.64,.84,13.98,24.57,stone);
        if(w>10.8) {
          capital(m,u,.57,23.72);
          light(m,u,.88,.32,14.2,17.78,ivory);
          light(m,u,.88,.35,19.02,23.54,ivory);
        }
      }
    });
  });
  edges(terrace,(x,z,w,angle)=>{
    m.frame(x,z,angle,()=>{
      front(m,0,0,w,18.14,18.98,rail);
      railing(m,0,-.02,w,18.98);
    });
  });
  for(const s of sides)m.frame(s*54,84.68,0,()=>dial(m));
  canopy(m);
  if(m.near)for(const side of sides)planting(m,side);
}

// The middle tier crosses the court behind the front gallery. Short
// perpendicular gables mark the fountain side and the four clock wing bays.
function lowerRoofs(m) {
  const bottom=25.42,cap=inset(3.7);
  const zs=[...new Set(cap.map(p=>p[1]))].sort((a,b)=>a-b);
  for(let i=1;i<zs.length;i++){
    const z=(zs[i-1]+zs[i])/2,xs=cuts(cap,z);
    for(let j=0;j<xs.length;j+=2)slab(m,(xs[j]+xs[j+1])/2,z,xs[j+1]-xs[j],zs[i]-zs[i-1],25.58,0xd9d6cc);
  }
  for(const side of sides) {
    const x=side*54;
    for(const dir of sides) {
      const z=dir>0?66.8:-65;
      roof(m,x,z,0,36.6,32.2,bottom+.69,7.52);
      roof(m,x,dir>0?78.28:-77,PI/2,21.8,24.6,bottom,5.99);
      roof(m,side*62.4,z,0,21.6,26.7,bottom+.16,5.83);
    }
    roof(m,side*57,-1.54,PI/2,56.8,40.8,bottom+.45,7.92);
    roof(m,side*53.9,-1.54,PI/2,51.6,36.4,bottom+3.92,9.74,.565);
    for(const z of [-41,39.5])roof(m,side*54.7,z,PI/2,28.5,19.4,bottom+.24,3.82);
    roof(m,side*31.4,65.38,0,31.4,15.8,bottom,3.78);
    roof(m,side*30,-66.72,0,35,20.66,bottom+.14,4.55);
  }
  roof(m,0,69.24,0,42,18.36,bottom+.04,4.06);
  roof(m,0,-75.8,0,47.8,43.4,bottom+.38,8.57);
}

function capital(m,x,z,y) {
  // Projecting bracket arms carry the white rafter tails.
  const a=([u,v])=>[x+u,y+v,z+.6+.4*v];
  const p=a([-.47,0]),q=a([.47,0]),r=a([1.11,.92]),s=a([-1.11,.92]);
  m.face(p,q,r,s,0xd9c0a1);
  m.tri(p,s,[p[0],s[1],z-.26],0xbdab91);
  m.tri(q,r,[q[0],r[1],z-.26],0xcaba9e);
  front(m,x,z+1.01,.47,y+.42,y+1.06,0xe8d2b4);
}

function galleryFace(m,w,n,y,h,round=false) {
  const r=(w-1)/n;
  front(m,0,0,w,y,h,0xd6d1c4,TEX.office,n,1);
  front(m,0,0,w,h,h+1.58,0xb6a997);
  if(!m.near)return;
  for(let i=0;i<=n;i++) {
    const x=r*(i-n*.5);
    if(round)m.ring(x,1.08,.5,.5,y,.44,.44,h-.26,stone,8,null);
    else pier(m,x,1.03,.88,.95,y,h-.16,stone);
    capital(m,x,1.05,h-.45);
    light(m,x,1.62,.46,y+.14,h-.67,ivory);
    if(round)m.box(x,1.08,.53,2.06,h+.24,h+.57,0xddc6ab);
  }
  m.box(0,1.11,w+1,1.49,h+.5,h+.88,0xe3d1b7);
}
function tower(m,z,w,d,y,t,n,k,round) {
  m.frame(0,z,0,()=>{
    m.box(0,0,w+6.8,d+6.6,y-1.16,y,rail);
    for(const dir of sides) {
      m.frame(0,dir*d/2,dir===1?0:PI,()=>{
        galleryFace(m,w,n,y,t,round);
        railing(m,0,3.18,w+6.6,y);
      });
      m.frame(dir*w/2,0,-dir*PI/2,()=>{
        galleryFace(m,d,k,y,t,round);
        railing(m,0,3.26,d+6.4,y);
      });
    }
    slab(m,0,0,w,d,t+1.58,ash);
  });
}
function upperRoofs(m) {
  m.box(0,1.6,75.6,90.4,25.34,32.17,stone,TEX.office,4.7,5.12);
  m.box(0,28.6,51,48.6,25.48,30.31,stone,TEX.office,4.66,5.1);
  tower(m,-20.4,74.4,36.4,30.62,36.26,16,8,false);
  tower(m,20.8,75.2,35.1,30.6,36.15,16,8,false);
  roof(m,0,-21.8,0,87.3,43.4,38.1,8.24,.81);
  roof(m,0,22.37,0,90.42,44.46,38.12,8.76,.82);
  for(const side of sides)
    roof(m,side*35.8,-.91,PI/2,31.62,19.5,37.91,3.78);
  tower(m,36.8,51.1,28,30.58,36.95,11,6,false);
  tower(m,27.81,48.9,36.6,40.08,46.37,10,8,true);
  // East crown. Both eave sweep and crest end contribute to the 63.6 m height.
  roof(m,0,27.81,0,65.74,46.84,48.64,12.12,.65);
}

export function study(m) {
  // The local facade looks towards +x, so the broad entrance faces the river.
  m.frame(0,0,-PI/2,()=>{
    baseStoreys(m);
    lowerRoofs(m);
    upperRoofs(m);
  });
}
