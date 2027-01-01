// Wonsan sea walk between the two suspension bridges. Its paved shape and
// raised bays use the same surveyed perimeter as the walkable surface.
// Lamp spacing, concrete joints, tide marks and boulders are estimates.
import { ShapeUtils, Vector2 } from 'three';
import { TEX, cos, sin, hypot, TAU, tint } from './model-kit.mjs';
import { pierRim, seaWalk } from '../../public/app-ext/north-land.js';

const enamel=0x619bad, iron=0x465862, salt=0xada99f;
const at=([x,z],y)=>[x,y,z];

function lamp(m,x,z,time){
  m.disc(x,z,.074,0,3.13,enamel,m.near?7:4);
  m.rect(x,z,.24,.24,3.41);
  if(!m.near){
    m.ring(x,z,.09,.09,3.04,.23,.23,3.33,0xe6e5d7,5,iron);
    return;
  }
  // Square concrete foot, chipped blue ankle and a wire cage around
  // the shallow milk-glass bowl. Keep the main path clear.
  m.box(x,z,.376,.376,-.02,.1,salt);
  m.disc(x,z,.133,.1,.18,iron,7);
  m.ring(x,z,.089,.089,.18,.078,.078,.32+.055*sin(time),0x95654b,7);
  m.ring(x,z,.092,.092,3.04,.153,.153,3.12,iron,7);
  m.ring(x,z,.106,.106,3.12,.209,.209,3.25,0xd4d4c6,10);
  m.ring(x,z,.209,.209,3.25,.206,.206,3.325,0xf2ecd9,10);
  m.ring(x,z,.247,.247,3.325,.241,.241,3.36,iron,10);
  m.ring(x,z,.212,.212,3.36,.062,.062,3.429,enamel,10);
  for(let i=0;i<4;i++){
    const a=i*TAU/4+.3,u=cos(a),v=sin(a),p=(r,h)=>[x+r*u,h,z+r*v];
    m.beam(p(.137,3.07),p(.241,3.23),.018,iron,3);
    m.beam(p(.241,3.23),p(.246,3.34),.018,iron,3);
  }
}

// A low broken belt of sea-worn rock. Surface facets are chosen once
// during the bake, with a different torn silhouette on each boulder.
function stone(m,x,z,scale,rand){
  const a=rand()*TAU,h=-3.09+scale*.57,b=scale*(.65+rand()*.28);
  const color=tint(0x807b70,.65+rand()*.6),weed=tint(0x51562c,.86+rand()*.29);
  const wet=h< -2.64||rand()<.27;
  const crown=[x+scale*.13,h+scale*.16,z-b*.09];
  const loop=Array.from({length:5},(_,i)=>{
    const u=cos(a+TAU*i/5)*scale,v=sin(a+TAU*i/5)*b,k=.43+rand()*.31;
    return [[x+u,-3.68,z+v],[x+k*u,h-.24*scale*rand(),z+v*k]];
  });
  for(let i=0;i<5;i++){
    const [p,q]=loop[i],[r,s]=loop[(i+1)%5];
    m.face(r,p,q,s,tint(color,.67+rand()*.27));
    m.tri(crown,s,q,tint(wet?weed:color,.91+rand()*.24));
  }
}

function pierWall(m,rand){
  for(let i=0;i<pierRim.length;i++){
    const a=pierRim[i],b=pierRim[(i+1)%pierRim.length];
    // Open both ends where the span joins, including the tapered inlet.
    if(i===0||i===32)continue;
    const dx=b[0]-a[0],dz=b[1]-a[1],len=hypot(dx,dz),u=dx/len,v=dz/len;
    const band=(low,high,c,t=0)=>m.wall(at(b,low),at(a,low),at(b,high),at(a,high),
      c,t,len/3.4,1);
    if(!m.near){band(-4.35,0,0x817c73);continue;}
    band(-4.35,-2.76,0x555a47,TEX.stone);
    band(-2.76,-.48,0x837d72,TEX.stone);
    band(-.48,-.09,0xa6a095);
    band(-.09,0,0xb4ae9e);
    // Irregular lip, pale water streaks and an olive band at the tide line.
    for(let d=.52;d<len-.18;d+=2+rand()*4.5){
      const x=a[0]+u*d,z=a[1]+v*d,p=(q,y)=>[x+u*q+v*.024,y,z+v*q-u*.024];
      const w=.055+rand()*.1;
      m.tri(p(-w,-.43),p(w,-.43),p(w*.42,-.54-rand()*.62),0x989287);
      if(rand()<.52)m.tri(p(-.17,-2.77),p(.17,-2.77),p(-.04,-2.73+rand()*.32),0x656248);
    }
    // Keep rocks away from the two abutments and the open water under them.
    for(let d=.67+rand();d<len-.61;d+=.98+rand()*2.55){
      const dist=.24+rand()*.58;
      stone(m,a[0]+u*d+v*dist,a[1]+v*d-u*dist,.34+rand()*.77,rand);
    }
  }
}

// Sample by distance along the footway so closer curve nodes do not
// bunch several lamps together on the bend.
function finish(m){
  let next=8.6,light=0,joint=3.36,length=0;
  for(let i=2;i<seaWalk.length;i++){
    const [x,z]=seaWalk[i-1],[a,b]=seaWalk[i];
    const len=hypot(a-x,b-z),u=(a-x)/len,v=(b-z)/len;
    const point=(s,t)=>[x+u*(s-length)-v*t,z+v*(s-length)+u*t];
    for(;next<length+len;next+=25.74)lamp(m,...point(next,-1.12),light++);
    if(m.near)for(;joint<length+len;joint+=6.58){
      const p=(s,t)=>at(point(joint+s,t),.019);
      m.face(p(-.016,1.32),p(.016,1.32),p(.016,-1.27),p(-.016,-1.27),0x867f73);
      if(Math.round(joint)%3===0){
        m.tri(p(.54,.45),p(.58,.46),p(0,.86),0x837f73);
        m.tri(p(.54,.45),p(.58,.46),p(.67,-.061),0x726f65);
      }
    }
    length+=len;
  }
}

// Clip each triangle to a local eight metre UV tile. This keeps the same
// texel density on the long straight, the tight curve and each small bay.
// The station apron has its own atlas, so neither model needs a new map.
function concrete(m,faces,shade){
  const clip=(poly,k,limit,sign)=>{
    const out=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length];
      const d=a[k]-limit,h=b[k]-limit;
      if(d*sign>=0)out.push(a);
      if(d*h<0)out.push(a.map((v,j)=>v+(b[j]-v)*d/(d-h)));
    }
    return out;
  };
  const tile=p=>Math.floor(p/8);
  const toUv=([x,z])=>[(x*.98146-z*.19168),(x*.19168+z*.98146),x,z];
  const local=pierRim.map(toUv);
  for(const [a,b,c] of faces){
    if(!m.near){
      for(const i of [a,c,b])m.vertex(at(pierRim[i],0),shade[i],0,[.5,.5]);
      continue;
    }
    const tri=[local[a],local[c],local[b]];
    const columns=tri.map(p=>tile(p[0]));
    for(let i=Math.min(...columns);i<=Math.max(...columns);i++){
      const band=clip(clip(tri,0,i*8,1),0,(i+1)*8,-1);
      if(band.length<3)continue;
      const rows=band.map(p=>tile(p[1]));
      for(let j=Math.min(...rows);j<=Math.max(...rows);j++){
        const poly=clip(clip(band,1,j*8,1),1,(j+1)*8,-1);
        const col=tint(0xc2bcae,.97+.025*sin(i*17+j*11));
        for(let t=2;t<poly.length;t++){
          const pts=[poly[0],poly[t-1],poly[t]];
          const [p,q,r]=pts.map(([,,x,z])=>[Math.round(x*50),Math.round(z*50)]);
          if((q[0]-p[0])*(r[1]-p[1])===(q[1]-p[1])*(r[0]-p[0]))continue;
          for(const [u,v,x,z] of pts)m.vertex([x,0,z],col,TEX.paving,[u/8-i,v/8-j]);
        }
      }
    }
  }
}

export function wonsanPier(m){
  let seed=301136627;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const points=pierRim.map(([x,z])=>new Vector2(x,z));
  const faces=ShapeUtils.triangulateShape(points,[]);
  const shade=pierRim.map(()=>tint(0xb8b4a8,.88+random()*.15));
  concrete(m,faces,shade);
  pierWall(m,random);
  finish(m);
}
