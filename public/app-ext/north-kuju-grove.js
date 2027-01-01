import {source} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {foliage} from './north-kuju-grit.js';

const {sin,cos,PI}=Math;
const bark=0x4b3e33;
function bough(k,p,q,r1,r2){
  const n=r1>.066?7:4;
  function ring([x,y,z],r,i){
    const t=2*PI*i/n;
    return [x+r*cos(t),y,z+r*sin(t)];
  }
  for(let i=0;i<n;i++)k.face(ring(p,r1,i),ring(q,r2,i),ring(q,r2,i+1),ring(p,r1,i+1),
    i%3===1?0x655849:bark,null,.856);
}

function* tree(k,clumps,next){
  const a=[0,.061,0],b=[.082,.538,-.024],c=[.45,1.495,.079];
  bough(k,a,b,.213,.133);
  bough(k,b,c,.135,.103);
  for(let i=0;i<6;i++){
    const t=i*2.383,q=[c[0]+cos(t)*(.42+next()*.31),2.341+next()*.78,.098+sin(t)*.691];
    bough(k,c,q,.071,.041);
    for(let j=0;j<4;j++){
      const u=t+1.48*j,dx=cos(u),dz=sin(u);
      const h=[q[0]+dx*.55,q[1]+.57+next()*.586,q[2]+.554*dz];
      bough(k,q,h,.034,.017);
      for(const n of [-1,1]){
        const tip=[h[0]+.35*dx+n*.256*dz,h[1]+.265+next()*.44,h[2]+.33*dz-n*.184*dx];
        rod(k,h,tip,.009,bark);
        for(let l=0;l<2;l++){
          const e=[tip[0]+.156*cos(t+l),tip[1]+.225+.174*next(),tip[2]+.162*sin(t+l)];
          rod(k,tip,e,.005,bark);
        }
        clumps.push([tip,.795+.38*next()]);
      }
    }
    yield;
  }
}

export function* grove(k,block){
  const next=source(5178),clumps=[];
  k.place(-11.432,0,14.274,0);
  yield* tree(k,clumps,next);
  block(-11.348,14.274,.247,.186,1.26);
  block(-11.016,14.34,.209,.171,2.165);
  k.place(0,0,0,0);
  return function* leaves(){
    k.place(-11.432,0,14.274,0);
    for(const [[x,y,z],r]of clumps){
      const a=PI*next();
      for(let j=0;j<3;j++){
        const theta=a+j*1.54;
        function corner(i,l){
          const h=r*.628*i,v=r*.458*l;
          const u=j===2?v:v*.339;
          return [x+h*cos(theta)-u*sin(theta),y+v*(j===2?.319:.956),z+h*sin(theta)+u*cos(theta)];
        }
        k.face(corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1),
          y<4?0xb6ce96:0xf5f6cd,foliage,.816);
      }
    }
    yield;
    k.place(0,0,0,0);
  };
}
