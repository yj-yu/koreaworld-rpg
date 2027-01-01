import {spindle,iron,lacquer,primer,shell,cream,blue} from './amrok-metal.mjs';

// The sides open above each half drum. A curved pair of bows wraps
// around the benches and meets the pivot at the top.
const colors=[0xb96859,0xd49f57,0x458773,0xc47564,0x477ba2,0xcb9a5a,0x609384];
function bucket(k,x,y,i){
  const paint=colors[(i+5)%colors.length];
  const part=(t,z,r=.854)=>[x+Math.cos(t)*r,y-1.146+Math.sin(t)*r,z];
  for(let j=0;j<10;j++){
    const a=Math.PI*(1+j/10),b=a+Math.PI/10;
    k.face(part(a,-.649),part(b,-.649),part(b,.649),part(a,.649),paint,.832);
    for(const d of [-1,1]){
      const z=d*.648,A=part(a,z),B=part(b,z);
      k.face([x,y-1.146,z],d>0?A:B,d>0?B:A,null,paint,.726);
      k.rod(part(a,z,.86),part(b,z,.86),.022,j===1&&i%3?primer:cream);
    }
  }
  k.box(x,y-1.871,0,.841,.043,1.264,iron);
  for(const d of [-1,1]){
    const u=x+d*.581;
    for(const t of [-1,0,1])k.box(u+t*.105,y-1.539,0,.098,.047,1.249,0x856047);
    k.box(u+d*.149,y-1.328,0,.056,.246,1.241,paint);
    k.box(x+d*.854,y-1.136,0,.061,.058,1.353,shell);
    k.box(x+d*.849,y-.921,0,.037,.039,1.302,cream);
    for(const v of [-.64,.64]){
      let p=part(d<0?Math.PI:0,v);
      for(let j=1;j<=6;j++){
        const a=j*Math.PI/12;
        const q=[x+d*.854*Math.cos(a),y-1.146+1.104*Math.sin(a),v];
        k.rod(p,q,.027,j===2&&i%4===1?primer:shell);
        p=q;
      }
      if(d<0)k.rod([x,y-.042,v],[x,y-1.161,v],.023,iron);
      k.rod([x,y-.631,v],[x+d*.731,y-.631,v],.017,cream);
    }
    k.box(x,y-1.145,d*.649,1.741,.052,.047,cream);
  }
  spindle(k,x,y,[[-.94,.064,iron],[.94,.064]],6);
}

const leg=0x468e82,teal=0x34766e;
function frame(k,h){
  for(const d of [-1,1]){
    const z=1.621*d;
    for(const j of [-1,1]){
      const x=4.612*j;
      k.box(x,.206,z,1.45,.491,1.193,0xaca391);
      k.box(x,.492,z,1.14,.133,.761,teal);
      k.box(x,.623,z,.776,.133,.547,leg);
      for(const a of [-1,1])for(const b of [-1,1]){
        k.barrel(x+a*.468,z+b*.29,[[.541,.066,iron],[.631,.056,iron],[.681,.034,primer]],6);
      }
      k.rod([x,.56,z],[0,h,z],.131,leg);
      k.rod([x,.51,z],[x,.51,-.024*d],.136,teal);
      k.rod([x*.505,.664,z+1.243*d],[0,h-.434,z],.111,lacquer);
      k.box(x*.505,.323,z+1.243*d,1.134,.762,.939,0xb6ab95);
      k.box(x*.505,.729,z+1.243*d,.791,.082,.665,teal);
    }
    k.box(0,.414,z,9.436,.242,.351,teal);
    k.box(0,2.741,z,7.476,.111,.144,leg);
    k.box(0,5.475,z,5.206,.13,.163,leg);
    k.box(0,h*.507,z,.329,h-.391,.428,teal);
    k.box(0,h-.509,z,.687,.974,.657,lacquer);
    if(d===1){
      for(const side of [-1,1])k.box(.274*side,5.011,z+.269,.05,9.664,.061,leg);
      for(let j=0;j<25;j++)k.box(0,.497+j*.379,z+.28,.526,.051,.059,iron);
    }
  }
  spindle(k,0,h,[[-1.997,.221,iron],[-1.971,.279,teal],[-1.463,.279,blue],
    [-1.33,.633,blue],[-.982,.633,primer],[-.932,.416,cream],
    [.932,.416,primer],[.982,.633,blue],[1.33,.633,blue],
    [1.463,.279,teal],[1.971,.279,iron],[1.997,.221]],16);
  for(let i=0;i<14;i++){
    const a=i*Math.PI/7;
    for(const d of [-1,1]){
      k.box(.487*Math.cos(a),h+.487*Math.sin(a),d*1.329,.069,.092,.076,cream);
    }
  }
}

// Fourteen stations fit the widely separated river and bridge views.
// Both rims use the same pivot points as the rods carrying the seats.
const H=11.36,R=9.117;
const point=(i,r,z)=>{
  const a=i*Math.PI/7+.059;
  return [r*Math.sin(a),H+r*Math.cos(a),z];
};
export function wheel(k){
  frame(k,H);
  for(let i=0;i<14;i++){
    const [x,y]=point(i,R,0);
    bucket(k,x,y,i);
    const [u,v]=point(i,7.084,0);
    spindle(k,u,v,[[-.967,.071,primer],[.967,.071]],6);
    for(const d of [-1,1]){
      const z=d*.817;
      const q=r=>point(i,r,z),n=r=>point(i+1,r,z);
      k.rod(q(.382),q(7.138),.048,i%3===1?shell:cream);
      k.rod(q(7.084),q(R),.042,blue);
      k.rod(q(7.084),n(7.084),.062,i%4===1?primer:blue);
      k.rod(q(2.726),n(2.726),.052,blue);
      k.rod(q(R),n(R),.018,iron);
      k.rod(q(7.084),n(R),.018,shell);
      k.rod(q(4.138),n(7.084),.018,cream);
      k.rod(q(.486),point(i+1,2.726,-z),.032,cream);
      k.box(u,v,z,.213,.236,.208,primer);
      k.box(x,y,z,.201,.257,.204,blue);
    }
  }
}

// Keep all fourteen cradles and both walkable levels in the skyline.
// The darker pivots remain visible through the white rays at distance.
export function outline(m,base){
  const hub=H+base;
  for(const d of [-1,1]){
    const z=1.621*d;
    for(const side of [-1,1]){
      m.beam([4.612*side,base,z],[0,hub,z],.331,leg);
    }
    m.box(0,z,.36,.46,base,hub,leg);
    m.box(0,z,9.37,.34,base,base+.5,leg);
    m.box(0,z,1.02,.54,hub-.53,hub+.53,blue);
  }
  for(let i=0;i<14;i++){
    const p=(j,r,z)=>{
      const [x,y]=point(j,r,0);
      return [x,y+base,z];
    };
    const [x,y]=p(i,R);
    m.beam([0,hub,0],p(i,R,0),.139,cream);
    m.beam(p(i,7.084,0),p(i+1,7.084,0),.147,blue);
    m.beam(p(i,R,0),p(i+1,R,0),.073,shell);
    m.box(x,0,1.531,1.376,y-1.934,y-1.121,colors[(i+5)%colors.length]);
    for(const d of [-1,1])m.beam([x,y,d*.647],[x,y-1.15,d*.647],.097,cream);
  }
}
