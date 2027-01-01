import {rod} from './north-moorings.js';
import {sides} from './north-songgok-palette.js';

export const paint=0x207dd6,fold=0x155499,edge=0x389aec;
const ink=0x212731,frost=0xbdd2d1;
function lamp(k,x,h,v,r){
  const p=(i,u,a)=>[u,h+a*Math.sin(i*Math.PI/6),v+a*Math.cos(i*Math.PI/6)];
  for(let i=0;i<12;i++){
    k.face(p(i,x,r),p(i+1,x,r),p(i+1,x-.036,r*.791),p(i,x-.036,r*.791),0x7c8990);
    k.face(p(i,x-.036,r*.791),p(i+1,x-.036,r*.791),
      [x-.048,h,v],null,i<6?frost:0xfff3c4);
  }
}
function wing(k,d){
  const arch=[[-4.058,.923],[-3.772,.936],[-3.544,1.236],[-3.4,1.293],
    [-2.576,1.292],[-2.433,1.161],[-2.302,.911],[-2.263,.765]];
  for(let i=0;i<arch.length-1;i++){
    const [x,h]=arch[i],[a,b]=arch[i+1];
    const point=(u,y,z)=>[u,y,z*d];
    const p=point(x,h,1.238),q=point(a,b,1.238);
    k.face(p,q,point(a,b,.688),point(x,h,.688),edge);
    k.face(point(x,h-.106,1.238),point(a,b-.106,1.238),q,p,paint,null,.717);
    k.face(point(x,h-.091,1.238),point(a,b-.091,1.238),
      point(a,b-.091,.69),point(x,h-.091,.69),fold);
  }
  k.box(-3.907,1.193,d*.964,.298,.538,.484,paint);
  k.box(-3.967,1.488,d*1.028,.216,.088,.358,0xe89935);
  k.box(-3.686,1.388,d*.772,1.238,.087,.113,edge);
}
export function* nose(k){
  k.box(-3.165,1.204,0,1.78,.818,1.536,paint);
  k.box(-3.126,1.643,0,1.878,.087,1.55,edge);
  k.box(-4.077,1.156,0,.095,.467,2.314,ink);
  k.box(-4.06,1.49,0,.027,.137,1.551,ink);
  for(let j=-7;j<=7;j++)k.box(-4.081,1.493,j*.101,.028,.114,.016,0x464851);
  for(let i=0;i<6;i++)k.box(-4.132,.98+.068*i,0,.034,.032,1.004,0x474950);
  k.box(-4.189,.817,0,.213,.195,2.432,ink);
  k.box(-4.303,.755,-.823,.027,.15,.372,0x2c4380);
  for(const d of sides){
    wing(k,d);
    for(const v of [.712,.997])lamp(k,-4.137,1.164,v*d,.123);
    k.box(-4.297,.771,.37*d,.045,.09,.159,frost);
    for(let i=0;i<5;i++)k.box(-2.883+.063*i,1.5,d*.775,.031,.071,.012,fold);
    rod(k,[-2.482,1.279,d*1.081],[-2.412,1.391,d*.77],.021,0x7f8786);
    yield;
  }
}
