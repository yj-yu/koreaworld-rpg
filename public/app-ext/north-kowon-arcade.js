import {wall,stone} from './north-kowon-paint.js';
import {rod} from './north-moorings.js';

export function* arcade(k,{x,y,front},block){
  // A porch recessed behind the first row of white balconies.
  k.place(x,y,front,0);
  k.box(0,3.376,1.018,37.162,.274,2.121,0xe2dfd6,wall);
  k.box(0,3.192,1.869,37.214,.109,.273,0xd1cdbf);
  for(const u of [-17.804,-12.012,-6.649,4.809,10.114,17.78]){
    k.box(u,1.621,1.357,.401,3.216,.433,0x85837c,wall);
    k.box(u,.227,1.357,.512,.473,.537,0x948e83,stone);
    k.box(u,3.106,1.357,.549,.305,.612,0xd9d5c7);
    k.box(u,2.94,1.357,.476,.082,.528,0xb6b2a8);
    block(x+u,y-.03,front+1.357,.516,.557,3.472);
  }
  yield;
  for(const [i,p]of [-6.649,10.114].entries()){
    k.place(x+p,y,front+2.664,0);
    for(const h of [3.681,5.314]){
      k.box(0,h,-.573,.064,.067,2.548,0x565653);
      rod(k,[0,h,-.668],[0,h+.328,-1.573],.023,0x787571);
    }
    k.box(0,4.464,.279,.163,1.62,.737,0x64645d);
    for(const s of [-1,1]){
      k.place(x+p+s*.089,y,front+2.943,-s*90);
      k.front(0,4.464,0,.687,1.553,0xffffff,[115+i*38,55,32,80]);
    }
    yield;
  }
}
