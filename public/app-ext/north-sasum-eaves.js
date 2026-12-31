import {pitch,rise} from './north-sasum-hall.js';

const tops=[0xd9d9ce,0xc6c8bd,0xe3e2d7,0xbabeb7,0xcdd2cc];
const ash=0x87908e,shade=0x7e756f;
const point=(x,z,y)=>[x,pitch(x,z)+y,z];

// Shallow troughs lie under rows of convex covers. Each foot is open
// under the outer lip. Tiles overlap towards the eave on both slopes.
function row(k,i,l,r,s){
  const x=(l+r)/2;
  for(let j=0;j<9;j++){
    const a=s*(j*.54-.008),b=s*(j*.54+.584),cap=.079;
    const color=tops[(7*i+3*j+(i*j)%4)%5];
    const A=point(l,a,.027),B=point(r,a,.027);
    const C=point(l,b,.058),D=point(r,b,.058);
    const L=point(l,b,.029),R=point(r,b,.029);
    k.face(A,C,D,B,color,null,.82);
    k.face(C,L,R,D,shade);
    const side=(p,z,d)=>point(x+p,z,d);
    for(const f of [-1,1]){
      const U=side(.083*f,a,.043),V=side(.085*f,b,.073);
      const q=side(.033*f,b,.081+cap),t=side(.03*f,a,.046+cap);
      k.face(U,V,q,t,f===1?0xafb5ae:color);
      k.face(V,side(0,b,.089),q,null,ash);
    }
    k.face(side(-.03,a,.046+cap),side(-.033,b,.081+cap),
      side(.033,b,.081+cap),side(.03,a,.046+cap),0xf0eddd);
    k.face(side(-.033,b,.081+cap),side(.033,b,.081+cap),side(0,b,.089),null,ash);
  }
  k.box(x,pitch(x,4.8)-.165,s*4.492,.117,.126,.756,0x514233);
}

export function* eaves(k){
  const n=42,w=17.532/n;
  for(let i=0;i<n;i++){
    const l=-8.766+i*w,r=l+w;
    for(const s of [-1,1])row(k,i,l,r,s);
    const x=(l+r)/2;
    k.box(x,4.994+rise(x),0,w+.01,.265,.416,ash);
    k.box(x,5.128+rise(x),0,w+.018,.127,.315,tops[i%5]);
    if(i%5===4)yield;
  }
  for(const s of [-1,1]){
    k.box(s*8.692,5.313,0,.132,.358,.282,0xbec0b7);
    for(const f of [-1,1])for(let j=0;j<9;j++){
      const a=f*j*.54,b=f*(j*.54+.579);
      const p=(d,v)=>point(8.74*s,d,v);
      k.face(p(a,-.154),p(b,-.154),p(b,.03),p(a,.03),0x775c49);
      k.face(p(a,.03),p(b,.03),p(b,.121),p(a,.121),ash);
    }
  }
}
