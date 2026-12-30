import {sides,plaster} from './north-kumgol-blocks.js';
import {trade,bulb} from './north-kumgol-glass.js';
import {seed} from './north-kumgol-paint.js';

const packs=[0xf3c950,0xb9c987,0xc6493b,0x4e989d,0x926746,0xee8b48];
const bottles=[0x753121,0x344a33,0x5f8c80,0x79903a];
function display(k,d){
  const x=d*3.57;
  k.front(x,1.47,-1.593,4.17,2.048,0x938f84,trade);
  const r=seed(d<0?19241:120832);
  for(let j=0;j<3;j++){
    const y=.62+j*.387;
    k.box(x,y-.041,-.426,3.974,.059,.568,0x9b7c54);
    if(j===1){
      for(let i=0;i<22;i++){
        const u=x+(i-10.5)*.164;
        const tint=bottles[Math.floor(i*.178)],h=.203+.06*(i%7)/7;
        k.box(u,y+h*.5,-.337,.121,h,.125,tint);
        k.box(u,y+h+.04,-.337,.052,.099,.052,tint);
        k.front(u,y+.116,-.269,.123,.111,[0xe1c597,0xc0342a,0xe5cf48,0xaac581][i%4]);
        k.front(u,y+h+.097,-.305,.067,.033,0xd8bf7f);
      }
    }else{
      for(let i=0;i<16;i++){
        const u=x+(i-7.5)*.232,h=.139+.156*r();
        const tint=packs[Math.floor(6*r())];
        k.box(u,y+h*.5,-.364,.214,h,.207,tint);
        k.front(u,y+h*.57,-.249,.176,h*.34,plaster);
        k.front(u,y+h*.61,-.241,.096,h*.134,tint);
      }
    }
  }
  k.box(x,1.833,-.393,4.14,.085,.751,plaster);
  for(const t of [-1,0,1])k.box(x+t*1.921,1.487,-.066,.09,2.194,.143,0x496164);
  k.box(x,2.289,-.81,2.7,.107,.234,0xf7d496,bulb);
}
export function* counters(k){
  for(const d of sides){
    display(k,d);
    yield;
  }
}
