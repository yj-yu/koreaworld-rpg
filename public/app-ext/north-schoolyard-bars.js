import {bicycle} from './north-parked-bike.js';
import {shaft} from './north-pegae-tube.js';

const enamel=0x4c87ab,iron=0x3a4f55,wood=0xb49866;
export function gym(k,ground,solid){
  function brace(x,z,top){
    const y=ground(x,z);
    k.box(x,y-.038,z,.282,.234,.288,0xa29d88);
    shaft(k,[x,y,z],[x,top,z],.052,enamel,6);
    shaft(k,[x,top-.059,z],[x,top+.033,z],.068,iron,5,.063,true);
    solid(x,z,.103,.103,top-y+.061);
  }
  // Three heights on the same bar run.
  const x=-32.662,z=12.728;
  for(let i=0;i<4;i++){
    const u=x+2.184*i,h=ground(u,z)+2.176-.224*i;
    brace(u,z,h);
    if(i>0)shaft(k,[u-2.184,h-.105,z],[u,h-.105,z],.029,iron,6);
  }
  for(const d of [-1,1]){
    const u=x+9+.363*d,b=z+2.414,h=ground(u,b)+1.092;
    for(let j=-1;j<=1;j++)brace(u,b+1.416*j,h);
    shaft(k,[u,h,b-1.904],[u,h,b+1.904],.045,wood,6,.046,true);
  }
  // Short climbing frame, set back from the long side of the yard.
  const X=35.132,Z=25.612,h=ground(X,Z)+2.744;
  for(const f of [-1,1]){
    const v=Z+f*.598;
    for(let j=0;j<2;j++)brace(X+3.657*j,v,h);
    shaft(k,[X,h,v],[X+3.657,h,v],.058,enamel,5);
  }
  for(let i=0;i<=10;i++)shaft(k,[X+.3657*i,h,Z-.598],[X+.3657*i,h,Z+.598],.034,wood,5);
  for(let i=0;i<7;i++){
    const y=h-.308*(i+1);
    shaft(k,[X+3.657,y,Z-.598],[X+3.657,y,Z+.598],.028,iron,5);
  }
  solid(X+3.657,Z,.06,.541,2.573);
  for(const side of [-1,1]){
    const u=side*12.61,b=4.475,y=ground(u,b);
    for(const f of [-1,1]){
      k.box(u+f*.915,y+.191,b,.134,.604,.438,iron);
      k.box(u+f*.915,y+.603,b-.214,.067,.726,.079,iron);
    }
    for(let j=0;j<3;j++)k.box(u,y+.473,b+.173*(j-1),2.716,.068,.163,wood);
    for(let j=0;j<2;j++)k.box(u,y+.744+.168*j,b-.17,2.716,.149,.066,wood);
    solid(u,b,1.298,.214,.961);
  }
  bicycle(k,ground,-15.288,4.613,0x326061);
  solid(-15.288,4.613,.853,.164,1.065);
}
