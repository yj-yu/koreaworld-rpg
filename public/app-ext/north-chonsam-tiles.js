import {roll} from './north-chonsam-ink.js';
import {white,cornice as e,rise} from './north-chonsam-rows.js';

const palette=[0xaba294,0x979890,0xb5aea4,0xb7b3a9,0x98938c];
const dark=0x615b56;
const top=e+rise;

function crest(k,x,y,z,u,h,v,r=.146){
  const dx=u-x,dz=v-z,n=Math.hypot(dx,dz);
  const a=-r*dz/n,b=r*dx/n;
  const p=[x+a,y,z+b],q=[x-a,y,z-b],m=[x,y+.178,z];
  const P=[u+a,h,v+b],Q=[u-a,h,v-b],M=[u,h+.178,v];
  k.face(q,m,M,Q,white,null,.86);
  k.face(m,p,P,M,0xe8e1d2,null,.88);
  k.face(q,m,p,null,0xd6cbba);
  k.face(P,M,Q,null,0xeeeadb);
}

export function* pitches(k,side,i){
  const col=palette[i%palette.length],mid=side*2.785;
  function row(x,z,u,v,h){
    const a=u-x,b=v-z,n=.079/Math.hypot(a,b);
    const dx=-b*n,dz=a*n;
    const p=[x+dx,e+.012,z+dz],m=[x,e+.107,z],q=[x-dx,e+.012,z-dz];
    const P=[u+dx,h+.011,v+dz],M=[u,h+.093,v],Q=[u-dx,h+.011,v-dz];
    k.face(p,m,M,P,col,roll,.82);
    k.face(m,q,Q,M,col,roll,.92);
    k.face(q,m,p,null,dark);
  }
  for(const s of [-1,1]){
    const z=s>0?3.628:-5.155;
    for(let j=-25;j<=25;j++){
      const x=j*.305;
      if(s>0&&Math.abs(x-mid)<4.816)continue;
      const d=Math.min(1,(7.78-Math.abs(x))/1.796);
      row(x,z,x,z+(-.773-z)*d,e+rise*d);
    }
    for(let j=-13;j<=13;j++){
      const d=1-Math.abs(j)/14;
      const z=-.773+j*.307;
      row(s*7.81,z,s*(7.78-1.796*d),z,e+rise*d);
    }
    for(const j of [-1,1]){
      crest(k,7.79*s,e+.042,j>0?3.594:-5.118,5.984*s,top+.045,-.773);
    }
    crest(k,s*4.86,top+.085,-.773,s*6.261,top+.288,-.773);
    yield;
  }
  // Projecting gable. Cut off each short eave course at the
  // diagonal corner before the white plaster triangle.
  for(let j=-15;j<=15;j++){
    const x=j*.309;
    const t=Math.min(1,(4.824-Math.abs(x))/2.872);
    row(mid+x,5.159,mid+x,5.106-t*.539,e+1.037*t);
  }
  for(const s of [-1,1]){
    for(let j=0;j<10;j++){
      const z=1.826+j*.294,d=Math.min(1,(5.106-z)/.896);
      row(mid+s*4.864,z,mid+4.824*s*(1-d),z,e+(rise+.037)*d);
    }
    crest(k,mid+4.845*s,e+.016,5.119,mid+1.95*s,e+1.028,4.568,.182);
    crest(k,mid+1.95*s,e+1.028,4.568,mid,top+.07,4.21,.183);
  }
  crest(k,mid,top+.092,3.026,mid,top+.334,4.586);
  k.box(-side*3.953,e+1.897,-2.41,.703,.148,.68,0x756a5a);
  k.box(-side*3.953,e+1.98,-2.41,.41,.052,.41,0x3f3934);
}
