// Shared geometry for the Chongchun Street halls. Local +Z faces the doors.
import { PI, TAU, sin, cos, hypot, tint } from './model-kit.mjs';

export const white=0xffffff, chalk=0xe4ded2, rim=0xf5eddb, dark=0x303639;
export const steel=0x959895, brass=0xc59553, paving=0xbcb6aa, slate=0x646a65;
export const pair=[-1,1];
export function panel(m,x,z,w,y,t,c,cell=0){
  const a=x-w/2,b=x+w/2;
  m.face([a,y,z],[b,y,z],[b,t,z],[a,t,z],c,cell);
}
export function patch(m,x,z,w,y,t,c,cell,cols,rows){
  const a=x-w/2,b=x+w/2;
  m.wall([a,y,z],[b,y,z],[a,t,z],[b,t,z],c,cell,cols,rows);
}
export function band(m,x,z,w,d,y,t,c,top=c){
  m.box(x,z,w,d,y,t,c,m.near?3:0,7,5.4,top);
}
export function edge(m,[x,z],[u,v],fn){
  const d=hypot(u-x,v-z);
  m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>fn(d));
}
// A pitched end panel from two eave heights, with an optional return.
export function fold(m,x,b,z,y,h,t,c,depth=0){
  m.face([x,y,z],[b,y,z],[b,t,z],[x,h,z],c);
  if(depth>0){
    m.face([x,h,z],[b,t,z],[b,t,z-depth],[x,h,z-depth],tint(c,.86));
    m.face([b,y,z-depth],[x,y,z-depth],[x,h,z-depth],[b,t,z-depth],tint(c,.76));
    for(const [u,v] of [[x,h],[b,t]])m.face([u,y,z],[u,y,z-depth],[u,v,z-depth],[u,v,z],c);
  }
}
// Vertical roundels have a projecting metal edge and a dedicated face.
// Keep the centre of the texture in the local armature, even for the back.
export function roundel(m,x,z,y,r,d,c,cell=0,n=32,step=0){
  const snap=u=>step?Math.round(u/step)*step:u;
  const p=(i,h)=>[x+snap(r*sin(i*TAU/n)),y+r*cos(i*TAU/n),h];
  const uv=i=>[.5+.5*sin(i*TAU/n),.5+.5*cos(i*TAU/n)];
  for(let i=0;i<n;i++){
    const a=p(i,z),b=p(i+1,z),back=p(i+1,z-d),end=p(i,z-d);
    m.tri([x,y,z],b,a,cell?white:c,cell,[[.5,.5],uv(i+1),uv(i)]);
    m.face(a,b,back,end,c);
    m.tri([x,y,z-d],end,back,tint(c,.72));
  }
}
export function door(m,x,z,w,y,h,c=steel){
  const t=y+h;
  panel(m,x,z,w,y,t,white,4);
  if(!m.near)return;
  const bar=(dx,b,a,u,r)=>m.box(x+dx,z+.052,b,.115,a,u,r);
  for(const s of [-1,0,1])bar(s*w/2,.097,y,t,c);
  for(const [a,b] of [[y,y+.143],[y+.32,y+.4],[y+h*.78,y+h*.78+.093],[t-.132,t]])bar(0,w+.098,a,b,c);
  for(const s of pair){
    const u=x+s*.153;
    m.beam([u,y+.81,z+.184],[u,y+1.48,z+.184],.046,rim,6);
    for(const h of [.84,1.46])m.box(u,z+.134,.053,.124,y+h-.03,y+h+.03,brass);
  }
}
export function sconce(m,x,z,y){
  m.box(x,z,.224,.146,y,y+.824,dark);
  m.box(x,z+.1,.183,.131,y+.073,y+.765,rim);
  panel(m,x,z+.193,.163,y+.12,y+.72,white,7);
}
// All risers are under 20 cm. The pavement under the bottom tread stays
// on the level apron, including the entire width of the flanking stairs.
export function stairs(m,x,z,w,landing,n,run,rise,base=0){
  const y=base+n*rise,deep=landing+n*run,top=z+landing;
  if(!m.near){
    m.box(x,z+deep/2,w,deep,-.64,y,paving);
    return y;
  }
  m.box(x,z+landing/2,w,landing,-.51,y,paving,5);
  m.tread(x,z+landing/2,w,landing,y);
  for(let i=0;i<n;i++){
    const h=y-i*rise,a=top+(i+.5)*run;
    m.box(x,a,w,run,-.56,h,i%2?0xb9b7af:0xc7bfb2);
    m.box(x,a+run/2,w,.076,h-.066,h+.006,0xdcd4c3);
    m.tread(x,a,w,run,h);
  }
  return y;
}
export function rail(m,x,z,w,y){
  m.box(x,z,w,.082,y+.868,y+.948,steel);
  m.box(x,z,w,.053,y+.387,y+.441,steel);
  const n=Math.ceil(w/1.65);
  for(let i=0;i<=n;i++)m.box(x-w/2+w*i/n,z,.063,.067,y-.03,y+.89,steel);
  m.rect(x,z,w,.123,y+.95,y-.17);
}
export function strip(m,x,z,w,d,y,c){
  m.box(x,z,w,d,-.49,y,0x797a6d,5);
  m.turf(()=>m.face([x-w/2,y+.025,z+d/2],[x+w/2,y+.025,z+d/2],
    [x+w/2,y+.025,z-d/2],[x-w/2,y+.025,z-d/2],c));
}
export function shrub(m,x,z,y,r,k){
  m.disc(x,z,r*.126,y-.125,y+r*.86,0x524331,6);
  for(let i=0;i<3;i++){
    const dx=r*sin(k+i*TAU/3)*.37,dz=r*cos(k+i*TAU/3)*.37,h=y+(.53+.114*i)*r;
    const a=x+dx,b=z+dz,c=[0x384e30,0x485f34,0x617644][i];
    m.ring(a,b,r*.39,r*.36,h-r*.29,r*.736,r*.61,h,c,8,null);
    m.ring(a,b,r*.736,r*.61,h,r*.46,r*.36,h+r*.327,tint(c,1.08),8,tint(c,1.18));
  }
  m.rect(x,z,r*1.12,r*1.12,y+r*1.09);
}

// Horizontal roofs have a four-sided collision format. Three rectangles
// and their tapered outer sections cover an octagon without a hole inside.
export function octagonDeck(m,x,z,r,h,low){
  const a=r*sin(PI/8),b=r*cos(PI/8);
  m.loft(x,z,b*2,a*2,h,low);
  for(const s of pair){
    (m.lofts??=[]).push(m.obstacles.length);
    m.block([[x-b,z+s*a],[x+b,z+s*a],[x+a,z+s*b],[x-a,z+s*b]],h,low);
  }
}
// A low, trimmed hedge. The second tier of leaves follows the seasons.
export function border(m,x,z,w,d,y,turn=0){
  m.frame(x,z,turn,()=>{
    strip(m,0,0,w,d,y+.096,0x7e874c);
    const n=Math.ceil(w/1.83);
    for(let j=0;j<n;j++){
      const u=w*((j+.5)/n-.5),a=.42+.05*sin(j*7),k=tint(0x435637,1+.08*cos(j*13));
      m.box(u,0,w/n-.075,d-.364,y+.132,y+a,k,0,3.5,3.4,tint(k,1.14));
      m.foliage(()=>m.box(u,0,w/n-.035,d-.343,y+a-.057,y+a+.199,0x637834,0,3.5,3.4,0x829044));
    }
    m.rect(0,0,w-.094,d-.247,y+.623);
  });
}

// The factory cart and the stadium share the same ball. Make panels by
// cutting one third off each edge of an icosahedron. Each cut vertex
// becomes a pentagon, each old triangle becomes a hexagon.
export function football(m,x,y,z,r){
  const phi=(1+Math.sqrt(5))*.5,v=[];
  for(const s of pair)for(const t of pair)v.push([0,s,t*phi],[s,t*phi,0],[t*phi,0,s]);
  const unit=([a,b,c])=>Math.hypot(a,b,c);
  const add=(a,b,t=1)=>a.map((u,i)=>u+t*b[i]);
  const norm=r/Math.hypot(1/3,phi);
  const place=p=>add([x,y,z],p,norm);
  const adjacent=v.map(a=>v.flatMap((b,i)=>Math.abs(unit(add(a,b,-1))-2)<.01?[i]:[]));
  const point=(a,b)=>place(v[a].map((t,i)=>(t*2+v[b][i])/3));
  for(let i=0;i<12;i++)for(const j of adjacent[i])for(const k of adjacent[i]){
    if(j>=k||!adjacent[j].includes(k))continue;
    const u=point(i,j),a=point(i,k);
    m.tri(u,a,place(v[i].map(t=>t*(2+1/Math.sqrt(5))/3)),0x263441);
    if(i>j)continue;
    const p=[u,point(j,i),point(j,k),point(k,j),point(k,i),a];
    for(let n=1;n<5;n++)m.tri(u,p[n],p[n+1],0xf4eee0);
  }
}
