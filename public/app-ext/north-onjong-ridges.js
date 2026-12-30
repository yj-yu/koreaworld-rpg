// Curved courses on the paired roofs, painted once for the whole lane.
import {eaves,sides} from './north-onjong-plots.js';
import {peak,crest} from './north-onjong-roof.js';
import {pan,slats} from './north-onjong-paint.js';

const trim=0xfffaec,cap=0xbd6352,shadow=0xcebeac;
function roundel(k,x,v){
  const y=eaves+.808;
  function point(i,r,z){
    const t=i*Math.PI/8;
    return [x+r*Math.cos(t),y+r*Math.sin(t),v+z];
  }
  for(let i=0;i<16;i++){
    k.face(point(i,.311,.084),point(i+1,.311,.084),
      point(i+1,.214,.113),point(i,.214,.113),trim);
    k.face([x,y,v+.048],point(i,.241,.048),point(i+1,.241,.048),null,0x735749);
  }
  k.front(x,y,v+.068,.278,.281,trim,slats);
}

function rake(k,x,z,s,clay){
  const e=z+.639,v=z+1.452;
  const u=x+4.357*s,r=e*(crest-peak)/(crest-eaves);
  const a=eaves+.093,b=peak+.068;
  const run=(p,t)=>[x+(u-x)*p,b+(a-b)*p,v+(r+(e-r)*p-v)*t];
  for(let i=0;i<2;i++){
    for(let j=0;j<2;j++){
      const t=i*.5,h=j*.5;
      const pts=[run(t+.5,h),run(t+.5,h+.5),run(t,h+.5),run(t,h)];
      if(s<0)pts.reverse();
      k.face(...pts,clay,pan);
    }
  }
  const A=[u,a,v],B=[x,b,v];
  const C=[x,b-.152,v+.046],D=[u,a-.152,v+.046];
  k.face(A,B,C,D,trim,null,.84);
}

export function* ridges(k,{x,w,z},s,index){
  const clay=[0xd3665b,0xdf7161,0xd45c58,0xe77367][index%4];
  const e=z+.64,mid=x+s*.365,span=w+.364,y=eaves+.036;
  const pieces=w>11?8:6;
  for(const t of sides){
    const along=(i,j)=>[mid+span*(2*i/pieces-1),y+(crest-eaves)*j/3,t*e*(1-j/3)];
    for(let j=0;j<3;j++)for(let i=0;i<pieces;i++){
      const p=[along(i,j),along(i+1,j),along(i+1,j+1),along(i,j+1)];
      if(t<0)p.reverse();
      k.face(...p,clay,pan);
    }
    k.box(mid,eaves-.054,t*e,span*2,.186,.159,trim);
    k.face([mid-span,eaves-.109,t*e],[mid+span,eaves-.109,t*e],
      [mid+span,eaves-.109,t*z],[mid-span,eaves-.109,t*z],shadow);
    const edge=mid+s*span;
    k.face([edge,eaves+.04,t*e],[edge,crest+.042,0],
      [edge+s*.042,crest-.128,0],[edge+s*.042,eaves-.128,t*e],trim);
    rake(k,x,z,t,clay);
    yield;
  }
  k.box(mid,crest+.034,0,span*2,.151,.179,cap);
  k.box(x,eaves-.079,z+1.49,8.83,.193,.163,trim);
  k.box(x,peak+.062,z*.59,.152,.141,z*.985,cap);
  roundel(k,x,z+1.464);
  const u=x+.643*s*w;
  k.box(u,eaves+2.615,-2.936,.778,.176,.824,0x8b4839);
  k.box(u,eaves+2.718,-2.936,.465,.067,.512,0x3b3837);
  k.box(u,eaves+2.37,-2.936,.66,.077,.697,0xf1d8b7);
}
