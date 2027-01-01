import {rods} from './north-suyang-rims.js';

export function endwall(m,a,b,ground){
  const bar=rods(m,v=>v);
  const clip=0x454346,iron=0x656461;
  for(const h of [.96,3.48,6.83,8.94]){
    m.block(a+.086,h,b-1.575,.216,.054,.208,iron,true);
    m.block(a+.086,h,b-2.252,.163,.029,.119,clip,true);
  }
  const p=(h,v,d=.163)=>[a+d,h,b-v];
  const high=p(9.537,1.575);
  bar(p(.517,1.575),high,.068,0x776351,8);
  bar(high,p(9.774,1.575,.238),.069,0x665949);
  bar(p(.517,1.575),p(.267,1.575,.312),.068,0x615447);
  bar(p(.22,2.252,.105),p(9.61,2.252,.105),.018,clip);
  m.hit(a+.138,b-1.575,.222,.185,9.775);
  const g=ground(a+.114,b-1.993);
  const h=g+.101;
  m.block(a+.054,h,b-1.993,.096,.446,.745,clip,true);
  for(let i=0;i<6;i++)m.block(a+.11,h+.04+i*.066,b-1.993,.059,.024,.73,iron,true);
  m.block(a+.102,h+.45,b-1.993,.208,.054,.886,0x928976,true);
  for(let i=-1;i<=1;i++)m.block(a+.154,h,b-1.993+i*.366,.033,.449,.026,0x504e49,true);
}
