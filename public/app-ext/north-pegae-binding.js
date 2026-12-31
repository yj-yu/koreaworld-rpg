import {cuts} from './north-pegae-board.js';
import {shaft} from './north-pegae-tube.js';

const two=(a,b,f)=>a.map((n,i)=>n*(1-f)+f*b[i]);
const ink=0x223244,steel=0x707f87,rubber=0x202738,orange=0xe54923;

export function binding(k,s,trim){
  const x=s*.176;
  // Laminate the steel edge around a shovel, waist and raised tail.
  let prev;
  for(const [z,y,r]of cuts){
    const l=[x-r,y,z],b=[x+r,y,z],a=[x-r,y+.023,z],c=[x+r,y+.023,z];
    if(prev){
      const [L,B,A,C]=prev;
      k.face(A,a,c,C,z>.78||z===-.61?orange:z>.21?trim:ink);
      k.face(L,B,b,l,rubber);
      k.face(B,C,c,b,steel);
      k.face(A,L,l,a,steel);
    }else k.face(b,l,a,c,ink);
    prev=[l,b,a,c];
  }
  k.face(...prev,orange);
  k.box(x,.024,.434,.019,.003,.326,ink);
  k.box(x,.042,.032,.102,.036,.413,steel);
  k.box(x,.071,-.147,.106,.071,.071,ink);
  k.box(x,.067,.218,.094,.051,.076,ink);
  k.box(x,.112,.044,.124,.115,.286,rubber);
  k.barrel(x,-.004,[[.114,.08,ink],[.185,.093,steel],[.205,.093,ink],[.251,.09]],6);
  k.box(x,.168,.106,.126,.027,.042,orange);
  k.box(x,.211,.083,.129,.023,.029,trim);
}

export function pole(k,{grip,tip},trim){
  const point=f=>two(grip,tip,f);
  shaft(k,point(-.064),point(.09),.02,rubber,5,.017,true);
  shaft(k,point(.09),point(.41),.011,steel,5,.009);
  shaft(k,point(.41),tip,.009,ink,5,.007);
  shaft(k,point(.943),point(.961),.041,ink,6,.043,true);
  const [x,y,z]=grip;
  k.barrel(x,z,[[y-.067,.052,ink],[y-.019,.074,trim],[y+.043,.069,trim],
    [y+.072,.044]],6);
}
