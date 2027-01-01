import {border,tuft} from './north-jongphyong-grass.js';
import {field} from './north-jongphyong-field.js';
import {source} from './north-kimchaek-kit.js';
import {poplars} from './north-jongphyong-poplar.js';
const {sin,cos}=Math;

function* verge(k,{ground},s){
  const rand=source(31842+731*s);
  const green=[0xd7ac5d,0xf5f491,0xceef9f,0xffc951][s];
  const patches=[85,101,122,43][s];
  for(let j=0;j<patches;j++){
    const u=rand()*56-26;
    if((u>2.722&&u<10.797)||(u>13.248&&u<16.811))continue;
    const x=u,v=u<-25?(u+25)*.389:0;
    const z=v+5.238+2.011*rand()+.378*(u< -13);
    const w=.382+.467*rand();
    const h=w*(.42+.556*rand());
    const y=ground(x,z)-.022;
    for(let i=0;i<3;i++){
      tuft(k,x,y,z,w,h,j+2.422*i,green);
    }
    if(j%12===0)yield;
  }
  for(let j=0;j<47;j++){
    const u=rand()*7.49-3.73;
    const v=2.26+.47*rand();
    const a=u*.15,x=u+7.05,z=5.883+v+a;
    tuft(k,x,ground(x,z)-.018,z,.473,.31+rand()*.293,u*2.21,green);
  }
  yield;
}

function* bankGrass(k,{rise},s){
  const rand=source(35211+s*1543),front=s===0?52:s===1?116:s===2?211:41;
  for(let i=0;i<front;i++){
    const x=(rand()-.5)*51,z=-16.324-rand()*(i%4===0?9.051:2.709);
    const a=rand()*3.142,h=(s===2?.662:.423)*(.69+rand());
    if(x>-7.323&&x<-3.863&&z< -17.726&&z> -21.639)continue;
    if(x>-5.193&&x<-1.972&&z> -19.191)continue;
    const y=rise(x,z)-.047;
    const green=[0xddb988,0xf7faac,0xd4f698,0xf7cd71][s];
    for(const t of [0,1.26])tuft(k,x,y,z,h*1.52,h,a+t,green);
    if(!(i%18))yield;
  }
}

// The first range includes the bare branches and last year's stalks.
// Everything past it is a quad so cuts convert exactly to index counts.
export function* growth(k,land){
  const cuts={};
  for(const [s,key]of ['bare','spring','summer','autumn'].entries()){
    yield* poplars(k,land,s);
    yield* verge(k,land,s);
    yield* field(k,land,s);
    yield* bankGrass(k,land,s);
    yield* border(k,land,s);
    cuts[key]=k.count;
  }
  return cuts;
}
