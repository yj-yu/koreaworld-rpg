import {rod} from './north-moorings.js';

export const radius=.249,track=.427;
const {sin,cos,PI}=Math;
const steel=0x84847b,alloy=0x5b594e,rubber=0x252526,iron=0x3d4040;

function point(i,r,d){
  const t=(i%32)*PI/16;
  return [r*cos(t),r*sin(t),d];
}
export function* wheel(k,s){
  const rim=[[.217,-.008,steel],[.224,-.013,alloy],[.231,-.019,iron],
    [.245,-.016,rubber],[radius,-.008,rubber],[radius,.008,rubber],
    [.245,.016,iron],[.231,.019,alloy],[.224,.013,steel],[.217,.008,steel],
    [.217,-.008]];
  for(let i=0;i<32;i++){
    for(let j=0;j<rim.length-1;j++){
      const [r,d,col]=rim[j],[a,b]=rim[j+1];
      k.face(point(i,r,d),point(i+1,r,d),point(i+1,a,b),point(i,a,b),col,null,.885);
    }
    if(i%2===0){
      const t=i%4===2?1:-1;
      rod(k,point(i-t*2,.026,t*.033),point(i,.221,.002*t),.0036,alloy);
      rod(k,point(i,.213,.002*t),point(i,.223,.002*t),.005,steel);
    }
    if(i%5===0)yield;
  }
  rod(k,point(17,.197,0),point(17,.224,0),.005,iron);
  for(let i=0;i<32;i+=4){
    const a=point(i,.036,.049),b=point(i+4,.036,.049);
    k.face(point(i,.036,-.049),point(i+4,.036,-.049),b,a,iron);
    for(const d of [-.049,.049]){
      k.face([0,0,d],point(i,.036,d),point(i+4,.036,d),null,alloy);
    }
  }
  k.box(0,0,s*.058,.042,.042,.023,steel);
}
