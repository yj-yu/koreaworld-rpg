// Estimates of the low garden walls between the mapped buildings.
// Keep the lane and the side street through to the south passable.
import {oak,gate,board,pan,petal} from './north-pukan-paint.js';
import {lintel} from './north-pukan-gate.js';
import {run} from './north-pukan-finish.js';
const pairs=[
  [-46.26,-.76,-36.9,-.32,1.82,-1.83],
  [-28.9,-2.54,-27,-2.68,1.72],
  [-23.87,-2.35,-13.7,-1.78,2.01,2.39],
  [-13.84,-1.86,-13.86,-3.94,1.81],
  [-13.89,-1.83,-4.77,-2.27,1.67],
  [4.23,-1.62,14.71,-2.25,1.86,.05],
  [14.67,-2.25,24.46,-2.82,1.68],
  [27.13,-2.46,34.21,-.72,1.88,-.5],
  [-35.88,6.6,-39.49,6.55,1.79],
  [-26.31,5.84,-32.59,6.62,1.86,-.22],
  [-13.68,6.88,-15.48,4.18,1.67],
  [-2.57,4.43,-5.71,5.64,1.91],
  [-2.05,15.14,-2.58,4.43,1.71,1.77],
  [12.88,3.93,9.81,2.35,1.74],
  [28.81,2.28,22.16,5.65,1.78,.46]
];
const {ceil,hypot,atan2,PI}=Math;
const clay=0x46484a,beech=0x805539,white=0xfff6e4;

function cap(k,w,h){
  const n=ceil(w/1.72);
  k.box(0,h+.025,0,w+.057,.091,.463,beech);
  for(const s of [-1,1]){
    for(let i=0;i<n;i++){
      const a=w*(i/n-.5),b=w*((i+1)/n-.5);
      k.face([a,h+.064,s*.283],[b,h+.064,s*.283],[b,h+.212,0],[a,h+.212,0],0xfbf8ef,pan);
      k.front((a+b)/2,h+.032,s*.269,b-a,.091,clay);
      for(let j=0;j<8;j++){
        k.front(a+(b-a)*(j+.65)/8,h+.053,s*.286,.119,.112,white,petal);
      }
    }
  }
  k.box(0,h+.211,0,w+.107,.076,.134,clay);
}
export function* walls(k,hit,ground){
  for(const [x,z,r,f,h,door]of pairs){
    const u=(x+r)/2,v=(z+f)/2,w=hypot(x-r,z-f),a=(r-x)/w,b=(f-z)/w;
    const angle=atan2(b,a)*180/PI,y=ground(u,v)+.125;
    function place(i,d,t=0){
      k.place(u+a*i-b*d,y,v+b*i+a*d,angle+t);
    }
    place(0,0);
    k.box(0,h*.5-.36,0,w,h+.72,.31,0xbca589);
    cap(k,w,h);
    place(0,.155);
    run(k,0,w,h,false);
    place(0,-.155,180);
    run(k,0,w,h,false,0xebe7dd,true);
    hit(u,y-.45,v,w,.436,h+.71,angle);
    if(door!=null){
      place(door,.166);
      for(const s of [-1,1]){
        k.box(s*.478,.919,.103,.965,1.986,.164,white,x%3>1?gate:board);
        k.box(s*.966,1.038,.047,.143,2.417,.341,white,oak);
        for(const j of [.403,1.55])k.box(s*.482,j,.21,.868,.094,.043,beech);
        k.box(s*.103,1.05,.21,.109,.18,.067,0x433a31);
      }
      lintel(k,0,2.028,.103,2.38);
      cap(k,2.57,2.17);
      hit(u+a*door-b*.217,y-.212,v+b*door+a*.217,2.12,.42,2.45,angle);
    }
    yield;
  }
}
