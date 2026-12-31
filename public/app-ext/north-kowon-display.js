import {octagon} from './north-kowon-octagon.js';
import {stone,wall,tin,grid,glass,night} from './north-kowon-paint.js';

function casement(k,u,hasLight,wide){
  const d=wide?2.646:2;
  k.box(u,1.692,.107,d+.14,1.698,.16,0x8d867b);
  k.front(u,1.698,.207,d,1.552,0xf1f0e6);
  k.front(u,1.701,.224,d-.115,1.455,0xafbdbb,hasLight?night:glass);
  for(const i of [-1,0,1])k.box(u+i*d*.253,1.718,.242,.042,1.493,.036,0xbebdb2);
  k.box(u,2.026,.25,d,.054,.042,0xdddacc);
  k.box(u,.864,.189,d+.32,.13,.393,0xc5c3b9,wall);
}
const run=[[-15.383,-4.184,-.293,2.593,12.344,15.785],
  [-14.387,-9.041,-3.695,8.934,14.1],[-4.95,4.95]];
export function* display(k,a,i){
  k.place(a.x,a.y,a.front,0);
  if(i!==3){
    const mint=i===1;
    const hue=mint?0x7dcfc2:i===2?0xb6cabb:0x8f8882;
    for(let j=0;j<a.bays;j++){
      const x=(j-(a.bays-1)*.5)*a.span;
      k.front(x,1.799,.045,a.span+.003,3.069,hue,wall,.818);
      k.front(x,.162,.093,a.span+.005,.312,0x97897e,stone);
    }
    for(const [b,u]of run[i].entries()){
      if(mint)octagon(k,u,1.807,2.658,1.808,b===1||b===3);
      else casement(k,u,b%3===0,i===0);
      yield;
    }
  }else{
    for(let j=-14;j<=14;j++){
      if(j%6===0)continue;
      const x=j*3.114;
      k.box(x,1.591,.089,2.67,2.861,.161,0x918b82);
      if(j%5===3||j%4===-1){
        k.front(x,1.55,.209,2.51,2.588,0xbbbbb2,tin);
      }else k.front(x,1.573,.211,2.499,2.711,j%3?0xd8d6ca:0xb4c4b9,grid);
      k.box(x,.306,.113,2.746,.195,.379,0x999389,stone);
      if(j%4===0)yield;
    }
  }
}
