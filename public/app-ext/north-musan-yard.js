import {title,paving,tag,random} from './north-musan-paint.js';

const {min}=Math;
const bone=0xe6e0ca,blue=0x375c72,steel=0x72868c;
const sides=[-1,1];

// The pavement above w256631068 stands 23 cm above the lot. Match
// both runs of the kerb. Each paved strip ends just under the stone
// lip. Leave the driving surface alone, including the bend west of it.
const corners=[-32.89,-27.03,-21.61,-16.24,-10.16,-5.02,0,5,10,15,20,25,31.6];
const curb=u=>u< -16.24?38.344+.20748*u:39.427+.274*u;
export function slope(u,v){
  if(u< -32.89||u>31.6||v<27.49)return;
  const d=v-curb(u);
  if(d>.139)return;
  return .037+.177*Math.max(0,Math.min(1,(d+2.5)/2.5));
}

function forecourt(k){
  for(let j=1;j<corners.length;j++){
    const l=corners[j-1],r=corners[j];
    for(let i=0;i<3;i++){
      const point=(u,n)=>[u,.037,27.5+(curb(u)-30)*n/3];
      k.face(point(l,i+1),point(r,i+1),point(r,i),point(l,i),0xe1dbcd,paving);
    }
    for(const [a,b,y,h] of [[-2.5,0,.037,.214],[0,.139,.214,.214]]){
      k.face([l,h,curb(l)+b],[r,h,curb(r)+b],[r,y,curb(r)+a],[l,y,curb(l)+a],
        j===6||j===7?0xe5dfcd:0xd2cabe,paving);
    }
  }
  for(const u of [-32.89,31.6])
    k.face([u,.037,curb(u)-2.5],[u,.214,curb(u)],[u,-.145,curb(u)],[u,-.145,curb(u)-2.5],steel);
}

// Cool, shaded pavers in the covered lanes, warmer ones in front of
// the gate. A break under each roof valley lets in a strip of sky.
export function* yard(k){
  const r=random(20191107);
  for(let i=-1;i<=6;i++){
    const a=i<0?-35.8:-32.7+i*8.4,b=i===6?27.5:-32.7+(i+1)*8.4;
    for(let j=-5;j<=4;j++){
      const l=-.31+j*6.55,w=l+6.55;
      const tint=[0xa39f91,0xa7a698,0xb0ada0,0xa2a097][Math.floor(4*r())];
      for(let v=a;v<b-.001;v+=4.2){
        const z=min(b,v+4.2);
        k.face([l,.033,z],[w,.033,z],[w,.033,v],[l,.033,v],tint,paving);
      }
      if(i>=0)k.face([l,.04,a+.139],[w,.04,a+.139],[w,.04,a-.139],[l,.04,a-.139],0xdddacf,paving);
    }
    if(i%2)yield;
  }
  forecourt(k);
  for(const n of sides){
    k.box(n*2.304,.061,29.174,.354,.071,2.964,0x636866);
    for(let i=0;i<21;i++){
      const a=n*2.304-.194,b=a+.388,v=27.832+i*.132;
      k.face([a,.102,v+.066],[b,.102,v+.066],[b,.102,v],[a,.102,v],steel);
    }
    const u=n*3.691;
    k.box(u,.561,28.182,.616,.098,.086,blue);
    k.box(u,3.544,28.182,.616,.085,.086,blue);
    k.box(u,3.37,28.301,.478,.172,.413,blue);
    k.box(u,3.231,28.3,.36,.111,.289,bone);
    for(let i=0;i<3;i++){
      const x=n*(5.653+i*1.247);
      k.box(x,1.146,28.164,.929,1.406,.053,blue);
      k.front(x,1.146,28.202,.862,1.32,i===1?0xefd3bb:bone);
      k.front(x,1.602,28.21,.631,.147,0x944438);
      for(let j=0;j<7;j++)k.front(x,1.378-j*.117,28.219,.35+.27*r(),.026,steel);
    }
  }
  k.box(0,4.103,28.481,7.166,1.316,.23,blue);
  k.box(0,4.103,28.591,6.964,1.199,.097,bone);
  k.front(0,4.103,28.644,6.464,1.13,0xffffff,title);
  k.box(0,4.806,28.474,7.462,.103,.665,steel);
  k.box(0,4.739,28.851,7.483,.15,.089,blue);
  for(const n of sides){
    k.box(n*3.926,4.077,28.533,.48,.583,.048,bone);
    for(const y of [3.945,4.075,4.205])k.box(n*3.926,y,28.57,.453,.043,.042,blue);
  }
  yield;
  for(let i=0;i<7;i++){
    const v=-28.5+i*8.4;
    for(const n of sides){
      // Both ends of the main aisle give a view of the hanging signs.
      const a=i===1||i===4?.942:.766;
      k.place(n*3.121,0,v,n*90);
      k.box(0,2.176,0,2*a,.502,.139,steel);
      k.front(0,2.176,.08,2*a-.066,.472,bone);
      k.front(0,2.176,.108,2*a-.118,.422,0xffffff,tag(i));
      for(const x of [-a*.67,a*.67])k.front(x,2.501,0,.038,.161,steel);
      k.front(0,2.58,0,2*a+.09,.056,steel);
      k.place(0,0,0,0);
    }
  }
}
