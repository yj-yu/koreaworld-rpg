import {bicycle} from './north-parked-bike.js';
import {frame} from './north-kimchaek-kit.js';
import {ring,rod} from './north-moorings.js';
import {lathe} from './north-pyongsong-tyres.js';

const steel=0xc7c9c1,chain=0x4e5554,green=0x3d9c8e;
const {PI,sin,cos}=Math;
// A pale turquoise roadster and a rack over the rear mudguard.
export function* roadster(k,{ground,block}){
  const x=.526,z=1.976,angle=-9.2;
  const c=cos(angle*PI/180),s=sin(angle*PI/180);
  const g=u=>ground(x+c*u,z+s*u);
  const pitch=Math.atan((g(.539)-g(-.539))/1.078);
  const y=(g(.539)+g(-.539))/2+.036;
  const q=frame(k,[x,y,z],angle,0,pitch);
  bicycle(q,()=>0,0,0,green);
  yield;
  for(const u of [-.539,.539]){
    for(let j=0;j<13;j++){
      const p=i=>[u+.382*cos(i*PI/13),.365+.382*sin(i*PI/13)];
      const a=p(j),b=p(j+1);
      q.face([...a,-.032],[...a,.032],[...b,.032],[...b,-.032],steel);
    }
    lathe(q,[[-.073,.02,chain],[-.051,.046,steel],[.051,.045,chain],[.071,.02,steel],[.081,0]],10,u,.365);
    yield;
  }
  for(const d of [-1,1]){
    rod(q,[-.699,.803,d*.119],[-.308,.803,d*.119],.015,steel);
    rod(q,[-.37,.802,d*.109],[-.549,.363,d*.064],.012,green);
    q.box(-.466,.846,d*.109,.087,.087,.043,chain);
  }
  for(let j=0;j<6;j++)q.box(-.683+.067*j,.799,0,.018,.02,.229,steel);
  q.box(-.649,.711,0,.064,.094,.094,0xbe3f29);
  lathe(q,[[.092,.101,steel],[.113,.106,chain],[.12,.047,steel],[.122,0]],14,-.074,.316);
  ring(q,-.074,.316,.122,.139,.009);
  rod(q,[.178,1.079,-.129],[.195,1.184,-.129],.013,chain);
  q.box(.2,1.171,-.129,.053,.032,.054,steel);
  // White fork wrap, second pedal and the latch on the chain guard.
  rod(q,[.486,.497,-.062],[.404,.696,-.056],.018,0xe1e2cf);
  rod(q,[-.074,.319,-.09],[.038,.476,-.111],.015,steel);
  q.box(.035,.463,-.154,.073,.026,.113,chain);
  q.box(-.579,.286,.088,.031,.078,.022,steel);
  block(x,z,1.823,.578,y+1.197,undefined,angle);
  yield;
}
