import {axis,line,chalk} from './north-onsong-circuit.js';
import {sign} from './north-onsong-letters.js';
import {shaft} from './north-pegae-tube.js';

const {sin,cos,PI}=Math;
const navy=0x173570,steel=0xb9bec3,white=0xfffdf2,coal=0x343a3e;
function pole(k,h){
  k.box(0,.091,0,.31,.318,.31,0xa49f96);
  k.box(0,.279,0,.207,.132,.207,navy);
  shaft(k,[0,.312,0],[0,h,0],.049,white,6,.044,true);
  for(const y of [.46,.717])shaft(k,[0,y,0],[0,y+.118,0],.051,navy,6);
}
function board(k,no){
  pole(k,1.924);
  k.box(0,1.732,.078,.538,.538,.068,steel);
  k.front(0,1.732,.114,.501,.501,white,sign(no));
}
function light(k,go){
  pole(k,2.53);
  k.box(0,1.923,.128,.462,1.07,.226,white);
  k.front(0,1.923,.244,.406,1.019,coal);
  for(let i=0;i<3;i++){
    const y=2.252-i*.326,lit=i===(go?2:0);
    shaft(k,[0,y,.245],[0,y,.276],.139,0x1f2426,10,.124);
    const tint=lit?(go?0x22fb8b:0xff3529):[0x5b3334,0x60523a,0x275143][i];
    shaft(k,[0,y,.269],[0,y,.279],.122,tint,10,.115);
    const node=j=>[.115*cos(-PI*j/5),y+.115*sin(-PI*j/5),.279];
    for(let j=0;j<10;j++)k.face(node(j+1),node(j),[0,y,.279],null,tint);
    let a,b;
    for(let j=0;j<=6;j++){
      const t=(j-3)*.476;
      const p=[.149*sin(t),y+.149*cos(t),.248];
      const q=[.144*sin(t),y+.144*cos(t),.314+.139*cos(t)];
      if(j){
        k.face(a,b,q,p,coal);
        k.face(p,q,b,a,0x1a1d21);
      }
      a=p;b=q;
    }
  }
  shaft(k,[0,2.464,0],[0,2.616,0],.099,0x87949e,7,.067,true);
}

function cone(k){
  k.box(0,.105,0,.331,.074,.331,coal);
  k.barrel(0,0,[[.119,.14,0xef4a1b],[.301,.093,chalk],[.419,.068,0xef4a1b],[.574,.032]],8);
}
export function lessons(k,block){
  function put(x,z,a,make,key){
    k.place(x,k.floor(x,z),z,a);
    make(k,key);
    block(x,z,.15,.15,make===cone?.58:make===light?2.61:2.023);
  }
  put(axis-2.548,-29.61,179,board,2);
  put(axis+2.548,-27.61,2,board,2);
  put(axis-2.548,-13.332,180,light,true);
  put(axis+2.548,-11.38,0,light,true);
  put(11.546,line+2.364,90,light,false);
  put(13.976,line-2.364,-90,light,false);
  put(25.723,1.249,151,board,3);
  put(-16.11,9.268,-88,board,2);
  put(27.326,line+2.239,90,board,5);
  put(-5.829,line+1.712,92,board,4);
  for(let i=0;i<4;i++)put(19.523+2.265*i,line-.355,13*i,cone);
  k.place(0,0,0,0);
}
