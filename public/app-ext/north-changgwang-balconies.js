import {zigzag} from './north-changgwang-plan.js';
import {granite,rail} from './north-changgwang-art.js';

const {atan2,PI,hypot,round}=Math;
const plaster=0xb8bab7;
const board=[0xb3b7ba,0xb5b5ae,0xa5a9ab,0x9ca3a4,0xbbbcb9];
function flat(k,x,h,w,j){
  const d=j%3===0?1.737:j%8===0?1.447:1.258;
  const l=x-w*.5,r=x+w*.5;
  const pale=board[j%5];
  // Side cheeks, the return of the parapet and its pale concrete sill.
  for(const [u,c]of [[l,0x9c9d98],[r,0xb7b5ac]]){
    k.face([u,h,0],[u,h,d],[u,h+1.11,d],[u,h+1.11,0],c,null,.77);
  }
  k.face([l,h,.03],[r,h,.03],[r,h,d],[l,h,d],0x8c918d);
  k.front(x,h+.527,d,w,1.083,pale,granite,.809);
  k.front(x,h+1.092,d+.052,w+.075,.111,0xcfd0c9);
  const b=x+(j%4-1.5)*w*.136;
  k.front(b,h+1.961,.168,.092,1.952,plaster);
  if(j%5===0)k.front(x,h+1.408,d,w,.555,0x8e9394,rail);
  if(j%8===0){
    const m=x+w*.357;
    k.front(m,h+1.704,d+.031,1.218,.915,0x939391,rail);
    k.front(m,h+2.35,d+.058,.71,.374,0xfbfbf7);
  }
}

export function* balconies(k){
  const chain=zigzag();
  for(let i=1;i<=27;i++){
    const [u,v]=chain[i],[x,z]=chain[i+1],w=hypot(x-u,z-v);
    if(w<4.8)continue;
    k.place(u,0,v,atan2(z-v,x-u)*180/PI);
    const core=i%6===2;
    const n=round(w/6.95);
    if(core){
      // Tall blind centre between opposing stair lights.
      k.box(w*.5,31.22,.12,2.226,47.1,.396,plaster,granite);
      for(const a of [1.25,w-1.25])k.box(a,31.3,.061,1.234,47.21,.396,0xa6adaa);
    }
    for(let j=0;j<13;j++){
      const h=7.55+j*3.61;
      if(core||x-u<2){
        for(let q=0;q<n;q++){
          const t=(q+.5)*w/n;
          k.front(t,h+1.832,.165,.117,2.093,plaster);
          k.front(t,h+2.421,.193,core?2.98:3.49,.103,plaster);
          k.front(t,h+.781,.198,core?3.54:3.821,.178,0xcecec7);
          if(j%4===1)k.front(t-.63,h+1.623,.14,1.017,1.48,0xb5aaaa);
        }
      }else{
        for(let q=0;q<n;q++){
          const p=triple(i,q,j);
          const u=(q+.5)*w/n;
          flat(k,u,h,w/n-.644,p);
          if(p%6===1)k.front(u,h+2.722,.156,w/n-.721,.261,0xe4dfcf);
        }
      }
    }
    k.box(w/2,54.811,.078,w,.477,.406,plaster);
    yield;
  }
  k.place(0,0,0,0);
}

function triple(i,q,j){
  // Keep the widths of the two bay types aligned on all floors.
  return 17*i+7*q+3*j;
}
