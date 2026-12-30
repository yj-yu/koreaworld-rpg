import {stake} from './north-pujon-rest.js';
import {position} from './north-pujon-sorting.js';
import {plank,weave,loam} from './north-pujon-paint.js';
import {rod} from './north-moorings.js';
import {line} from './north-pujon-track.js';

const {cos,sin,PI}=Math;
const wicker=0xc29652,twist=0xa67943;

export function* loading(k,g,block){
  for(let i=0;i<4;i++)for(let j=0;j<5;j++){
    const p=(a,b)=>{
      const v=18.215+(j+b)*1.511,u=line(v)+3.759+1.782*(i+a);
      return [u,g(u,v)+.044,v];
    };
    k.face(p(0,1),p(1,1),p(1,0),p(0,0),0xf7e3c0,loam);
  }
  const [x,z]=stake,y=g(x,z)+.044;
  k.box(x,y+.431,z,.149,1.148,.154,0x65503a);
  k.box(x,y+.875,z,.184,.132,.184,0xcdaf74,weave);
  block(x,y-.159,z,.189,.191,1.17);
  const [a,b,r]=position,u=a+.463*cos(r),v=b+.463*sin(r),w=g(a,b)+.044;
  k.box(u,w+.092,v,.598,.51,.603,0xae845a,plank);
  for(const s of [-1,1])k.box(u,w+.276,v+.296*s,.631,.088,.052,0x674736);
  block(u,w-.171,v,.642,.684,.941);
  k.barrel(u,v,[[w+.331,.215,twist],[w+.387,.236,twist],
    [w+.692,.292,wicker],[w+.737,.292,twist],
    [w+.739,.256,wicker],[w+.632,.215,twist],[w+.628,.073,0x574124]],16);
  for(let i=0;i<16;i++){
    const p=(j,y,d)=>[u+d*cos(j*PI/8),w+y,v+d*sin(j*PI/8)];
    k.face(p(i,.374,.244),p(i+1,.374,.244),p(i+1,.688,.304),p(i,.688,.304),0xf4e4bb,weave);
    rod(k,p(i,.361,.251),p(i,.72,.304),.011,twist);
  }
  yield;
}
