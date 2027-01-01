import {roll} from './north-sunchon-ink.js';

// Each tile course runs straight down a pitch. Shorten the outer
// rolls on a hipped end against the diagonal cut from the ridge.
const {floor,abs,min}=Math;
const tones=[0xa29c90,0x8e9088,0x747a77,0x999b96,0x888277,0x8e9291];

function crest(k,x,y,z,u,h,v){
  const w=.17;
  const dx=u-x,dz=v-z,q=w/Math.hypot(dx,dz),a=-dz*q,b=dx*q;
  const r=[x+a,y,z+b],l=[x-a,y,z-b],m=[x,y+.184,z];
  const R=[u+a,h,v+b],L=[u-a,h,v-b],M=[u,h+.184,v];
  k.face(l,m,M,L,0xf2ecdb);
  k.face(m,r,R,M,0xe8e2cd);
  k.face(l,m,r,null,0xd3cbb4);
  k.face(R,M,L,null,0xebe7d0);
}

export function cap(k,form,i){
  const {a,b,h,rise,run}=form;
  const t=h+rise;
  const n=floor(a*2/.316);
  for(const s of [-1,1]){
    for(let j=0;j<n;j++){
      const x=((j+.5)/n-.5)*a*2;
      const d=a===run?1:min(1,(a-abs(x))/(a-run));
      fluteAt(x,s*b,s,0,d,i);
    }
    if(a!==run){
      const count=floor(b*2/.323);
      for(let j=0;j<count;j++){
        const z=((j+.5)/count-.5)*b*2,d=1-abs(z)/b;
        fluteAt(s*a,z,0,-s,d,i+2);
      }
    }
    for(const dir of [-1,1]){
      crest(k,dir*a,h+.009,s*b,dir*run,t+.041,0);
    }
    crest(k,s*(run-1.199),t+.068,0,s*(run+.277),t+.323,0);
  }
  k.box(-run*.643,t+.513,-.991,.573,.125,.621,0x78716a);
  k.box(-run*.643,t+.585,-.991,.289,.031,.342,0x4e453a);

  function fluteAt(x,z,cs,sn,d,j){
    const bridge=d*(cs?b:a-run);
    const S=tones[j%6],w=.078;
    const p=(u,y,v)=>[x+cs*u-sn*v,h+y,z+sn*u+cs*v];
    const l=p(-w,.007,.041),r=p(w,.007,.041),m=p(0,.095,.041);
    const q=p(-w,rise*d+.006,-bridge),o=p(0,rise*d+.091,-bridge),b2=p(w,rise*d+.006,-bridge);
    k.face(l,m,o,q,S,roll,.83);
    k.face(m,r,b2,o,S,roll,.88);
    k.face(r,m,l,null,0x60574b);
  }
}
