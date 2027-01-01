// Two wires sag between the insulators. A few narrow flues pierce
// the tiles on the downhill side of the ridge.
import {rod} from './north-moorings.js';
import {frame} from './north-pukan-rafters.js';
import {place} from './north-pukan-finish.js';
import {street} from './north-pukan-plots.js';
import {oak} from './north-pukan-paint.js';

const posts=[[-41.1,-.307],[-20.76,-1.52],[-4.23,-1.214],[12.81,-1.74],[29.28,-1.16]];
const wire=0x35312d,white=0xded4b8,shade=0x666866;
const bulb=[501,41,0,0];

export function* cables(k,hit,ground){
  let previous;
  for(const [n,[x,z]] of posts.entries()){
    const h=ground(x,z)+5.759+(n%2)*.183;
    k.place(x,h,z,0);
    k.box(0,-2.967,0,.175,6.23,.164,white,oak);
    k.box(0,-5.481,0,.212,1.48,.218,0x918472);
    k.box(0,-.217,0,.109,.106,1.073,0x706356);
    k.box(0,.12,0,.201,.064,.192,shade);
    for(const s of [-1,1]){
      k.barrel(0,s*.39,[[-.19,.043,white],[-.087,.054,0x7d846f],[-.045,.038,white],[.01,.036]],6);
    }
    if(n%2===0){
      rod(k,[0,-.627,0],[0,-1.066,.58],.036,shade);
      k.barrel(0,.58,[[-1.197,.191,shade],[-1.13,.14,0x65736d],[-1.031,.061]],8);
      k.box(0,-1.234,.58,.119,.097,.123,0xffdb8c,bulb);
      k.front(0,-1.285,.588,.116,.063,0xffdab1,bulb);
    }
    k.place(0,0,0,0);
    hit(x,h-6,z,.216,.222,6.16);
    if(previous){
      const [u,y,v]=previous;
      for(const d of [-.39,.39]){
        const p=t=>[u+t*(x-u),y+t*(h-y)-2.42*t*(1-t),v+t*(z-v)+d];
        for(let j=0;j<6;j++)rod(k,p(j/6),p((j+1)/6),.0075,wire);
      }
    }
    previous=[x,h,z];
    yield;
  }
}
export function flues(k,y){
  const pipes=[2663,2660,2401,2652,2381,2459,2413,2380];
  for(const q of street){
    const i=pipes.indexOf(q.id);
    if(i<0)continue;
    const room=q.rooms[0],a=frame(room);
    place(k,q,y);
    const x=(q.id%2?-1:1)*a.a*.53,v=a.v+.42*(q.v<0?1:-1)*a.d;
    const h=a.t+a.rise-.94,r=i%2?.149:.102,t=i%2?0x9c5c39:0x807267;
    k.barrel(x,v,[[h,r*1.48,0x65584d],[h+.533,r*1.523,t],[h+.61,r,t],
      [h+1.352,r,shade],[h+1.516,r*1.08]],7);
    k.box(x,h+1.518,v,r*1.18,.015,r*1.18,0x312b2a);
  }
}
export function lamps(T){
  const data=new Uint8Array(64*28*4);
  function mark(i,j,r,g,b){
    data.set([r,g,b,255],((27-j)*64+i)*4);
  }
  for(let i=9;i<=18;i++)for(let j=20;j<=26;j++)mark(i,j,49,29,12);
  for(let j=4;j<7;j++)for(let i=61;i<=63;i++)mark(i,j,235,177,103);
  const map=new T.DataTexture(data,64,28);
  map.needsUpdate=true;
  return map;
}
