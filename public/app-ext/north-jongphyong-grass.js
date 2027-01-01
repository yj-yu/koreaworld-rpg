import {grass,limbs} from './north-jongphyong-leaves.js';
import {source} from './north-kimchaek-kit.js';
const {sin,cos}=Math;

export function tuft(k,x,y,z,w,h,a,c){
  const p=(t,d)=>[x+w*(t*cos(a)+.144*d*sin(a)),y+h*d,z+w*(t*sin(a)-.144*d*cos(a))];
  k.face(p(-.462,0),p(.462,0),p(.639,1),p(-.639,1),c,grass,.767);
}

export function* border(k,{rise,ground},s){
  const rand=source(344658+s*91);
  const col=[0xd6a563,0xecf5ad,0xe1fcab,0xfbc553][s];
  for(let j=0;j<[68,137,204,45][s];j++){
    const x=rand()*52-26;
    if(x> -4.349&&x<-.806)continue;
    const z=-5.063-.358*rand()-rand()*.523;
    const h=(s===2?.356:.241)*(.712+.51*rand());
    const y=ground(x,z)-.027;
    for(const a of [0,.961])tuft(k,x,y,z,h*2.436,h,j+a,col);
    if(!(j%21))yield;
  }
  for(let j=0;j<52;j++){
    const x=(rand()-.5)*49,z=-13.719-rand()*2.583;
    if(x> -4.632&&x<-.928)continue;
    const h=.281+.363*rand();
    tuft(k,x,rise(x,z)-.073,z,h*1.648,h*.783,x,col);
  }
  yield;
  if(!s)return;
  for(let j=0;j<19;j++){
    const x=24*rand()-13,z=-16.587-.788*rand();
    if(x> -5.141&&x<-1.383)continue;
    for(let i=0;i<(s===2?5:2);i++){
      const u=x+rand()*.437,v=z+rand()*.253;
      const w=.543+rand()*.271,h=.448+rand()*.67;
      const a=i*.719+j,d=cos(a),b=sin(a),y=rise(u,v);
      const p=(l,t)=>[u+w*d*l+t*.194*b,y+h*t,v+w*b*l-t*.194*d];
      k.face(p(-.28,0),p(.28,0),p(.67,1),p(-.67,1),col,limbs[i&1],.768);
    }
    if(!(j%4))yield;
  }
}
