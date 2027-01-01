// Split cane, wrapped hoops and paired wooden grips. Read off
// the same strip of weaving as the field baskets at the row ends.
import {sides} from './north-insam-beds.js';
import {weave} from './north-insam-paint.js';
import {frame} from './north-kimchaek-kit.js';

const {sin,cos,PI}=Math;
export function basket(k,w,d,h){
  const lip=0x9a6237,n=20;
  const p=(i,t,y)=>[cos(i*2*PI/n)*w*t,h*y,sin(i*2*PI/n)*d*t];
  for(let i=0;i<n;i++){
    const j=i+1,c=i%2?0xffffff:0xf6e2bc;
    k.face(p(i,.81,0),p(j,.81,0),p(j,.991,.88),p(i,.991,.88),c,weave);
    k.face(p(i,.81,0),p(j,.81,0),[0,0,0],null,0xa97342);
    k.face(p(i,1.017,.866),p(j,1.017,.866),p(j,1.017,1),p(i,1.017,1),lip);
    k.face(p(i,.936,1),p(i,1.017,1),p(j,1.017,1),p(j,.936,1),0xf1c16e);
    k.face(p(i,.934,1),p(j,.934,1),p(j,.954,.819),p(i,.954,.819),0xc68646);
    if(i%2){
      const v=(m,t)=>p(i+m,1.029,t);
      k.face(v(-.081,.871),v(.081,.871),v(.081,1),v(-.081,1),0x59382a);
    }
  }
  for(const s of sides){
    for(const a of sides)k.box(w*s,h+.018,.05*a,.021,.067,.019,lip);
    k.box(w*s,h+.059,0,.024,.018,.128,0xb87a35);
    k.box(w*s,h+.059,0,.026,.021,.081,0xe3af6d);
  }
}

export function lining(k,r,w,d,h){
  for(let i=0;i<75;i++){
    const a=6.284*r(),b=Math.sqrt(r());
    const x=w*.849*cos(a)*b,z=d*.83*sin(a)*b,y=h+.018*r();
    const q=frame(k,[x,y,z],r()*360);
    const t=.023+.024*r();
    q.face([-t,0,0],[0,.013,-.026],[t,.024,.002],[0,.009,.017],
      i%3===2?0x54703d:i%3?0x8a963f:0x698043);
  }
}
