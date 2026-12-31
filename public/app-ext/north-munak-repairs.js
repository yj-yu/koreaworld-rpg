import {rod} from './north-moorings.js';
import {lime} from './north-munak-swatch.js';

const {sin,cos,PI}=Math;
// Two hand marks on the plaster beside a door under repair.
function hand(k,x,y,d){
  const point=(u,h)=>[x+d*(u-.134*h),y+h+.129*u,2.518];
  const palm=j=>point(.046*cos(j*PI/7),(.053+.006*cos(j*PI))*sin(j*PI/7));
  for(let j=0;j<14;j++)k.face(palm(j),palm(j+1),point(0,0),null,0xc9c3b6,lime);
  for(let i=0;i<4;i++){
    const u=(i-1.54)*.019;
    const a=u*1.69,h=[.103,.119,.108,.084][i];
    k.face(point(u-.008,.044),point(u+.008,.044),
      point(a+.006,h),point(a-.006,h),0xcec9bf,lime);
  }
  k.face(point(-.05,.017),point(-.029,.021),
    point(-.06,.063),point(-.073,.054),0xc9c5b9,lime);
}
function shovel(k,x,y){
  const blade=0x60605c,wood=0x98724c;
  const p=(u,v)=>[x+u+.22*v,y+v,3.249-v*.576];
  const tip=p(0,1.193);
  rod(k,p(0,.221),tip,.023,wood);
  rod(k,p(-.103,1.284),p(.103,1.284),.026,wood);
  for(const d of [-1,1]){
    rod(k,tip,p(.084*d,1.28),.014,blade);
    const a=p(.12*d,.314),b=p(.128*d,.08);
    a[2]+=.056;b[2]+=.036;
    k.face(p(0,.057),p(0,.289),a,b,blade,null,.734);
    k.face(p(0,-.008),p(0,.059),b,null,0x82847e);
  }
}
export function repairs(k,ground,block){
  hand(k,8.736,1.544,1);hand(k,9.077,1.477,-1);
  const x=8.862,z=3.278,y=ground(x,z);
  for(let i=0;i<3;i++){
    for(let j=0;j<3-i;j++){
      const a=x+(j-1+i*.49)*.469,b=z+.036*cos(i+2*j);
      k.box(a,y+i*.188+.092,b,.451,.187,.303,i===1?0xb9ad9a:0xcebfaa,lime);
      for(const d of [-1,1])k.box(a+d*.105,y+i*.188+.187,b,.139,.005,.178,0x756b5e);
    }
  }
  block(x,y,z,1.416,.374,.573);
  shovel(k,x-1.018,ground(x-1.018,3.249));
  block(x-1.019,y,2.971,.244,.691,1.286);
}
