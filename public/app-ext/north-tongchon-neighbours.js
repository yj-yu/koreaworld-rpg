import {rings,arm} from './north-arm-poses.js';
import {heels} from './north-pedestrian.js';
import {portrait,frame} from './north-kimchaek-kit.js';
import {jacket} from './north-tongchon-dress.js';
import {rod} from './north-moorings.js';
import {corner} from './north-tongchon-walk.js';

const sides=[-1,1],skin=0xd89d7a;
export const visitors=[
  [-1.266,9.302,.796,172,0xa1b7af,0x758780,0x293441,1],
  [-2.023,9.625,.796,202,0x4e4347,0x392f35,0x463b47,0],
  [3.592,9.999,.503,0,0x505261,0x393946,0x343437,2],
  [2.821,9.959,.503,0,0x89675e,0x563e3a,0x51464a,1]
];
function leg(k,d,sit,cloth){
  const x=d*(sit?.137:.11);
  if(sit){
    // The third tread carries the shoes, the fifth the upper leg.
    const thigh=frame(k,[d*.099,.413,0],-d*6,1.485);
    rings(thigh,[[0,-.419,0,.069,.075],[0,-.311,0,.093,.081,cloth],
      [0,-.078,0,.106,.104,cloth],[0,.05,0,.087,.096,cloth]],9);
    rings(k,[[x,.078,.62,.053,.067],[x,.151,.599,.065,.069,cloth],
      [x,.255,.501,.073,.084,cloth],[x,.361,.442,.083,.081,cloth],
      [x,.449,.388,.068,.081,cloth]],9);
  }else{
    rings(k,[[x,.082,.037*d,.059,.065],[x,.218,0,.071,.077,cloth],
      [x,.439,.048,.079,.091,cloth],[x,.746,0,.09,.111,cloth],
      [x*.833,.896,0,.081,.093,cloth]],9);
  }
  heels(frame(k,[x,0,sit?.617:.037*d],90-d*4),[0,0,0]);
}
function pouch(k){
  const dark=0x43312e;
  k.box(.207,.813,-.081,.105,.193,.221,dark);
  k.box(.256,.861,-.081,.025,.078,.227,0x634c40);
  k.box(.268,.828,-.081,.021,.027,.037,0xc69f64);
  for(const d of sides)rod(k,[.21,.873,-.087+d*.089],[.125,1.299,-.002],.012,dark);
}
export function* byDoor(k,add){
  for(const [i,[,,,,tone,shade,cloth,hair]] of visitors.entries()){
    add('reader'+i);
    const sit=i>1,y=sit?.397:.847;
    const coat=frame(k,[0,y,0],0,sit?.224:.047);
    jacket(coat,tone,shade);
    for(const d of sides){
      leg(k,d,sit,cloth);
      const high=i===0&&d===1;
      const hand=sit?[.098*d,.566,.379]:high?[.138,1.434,.455]:
        [d*.241,.781,i===1?.167:.086];
      arm(k,coat.point([d*.171,.392,0]),hand,d,tone,skin);
    }
    if(i===1)pouch(k);
    yield;
    add('look'+i);portrait(k,skin,hair);
    if(i===2){
      k.box(0,.073,.041,.226,.086,.183,0x3e3e40);
      k.box(0,.044,.102,.207,.024,.157,0x3b393d);
    }
    yield;
  }
}
export function watchDoor(j,time){
  for(const [i,[u,v,b,a]] of visitors.entries()){
    const [x,z]=corner(u,v);
    const body=j['reader'+i],head=j['look'+i];
    const y=i>1?.397:.847,lean=i>1?.224:.047;
    const angle=-(45+a)*Math.PI/180;
    body.position.set(x,b,z);body.rotation.set(0,angle,0);
    head.position.set(0,y+.571*Math.cos(lean),.571*Math.sin(lean))
      .applyQuaternion(body.quaternion).add(body.position);
    const wait=Math.sin(.683*time+i*.83);
    const turn=i>1?(i===2?-.69:.69)*(.7+.25*wait):.184*wait;
    head.rotation.set(lean+.044*Math.sin(time+i),angle+turn,.042*wait,'YXZ');
  }
}
