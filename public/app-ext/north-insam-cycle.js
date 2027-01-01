// Prop the step-through bicycle beside the west gate. The stem
// tilts back and the double down tube curves into the chain case.
import {rod} from './north-moorings.js';
import {frame} from './north-kimchaek-kit.js';
import {sides} from './north-insam-beds.js';
import {wheel,carrier,steel,iron,red} from './north-insam-wheels.js';

function struts(k){
  const r=(a,b,w,c=red)=>rod(k,a,b,w,c);
  const lip=[.356,.884,0],hub=[-.042,.292,0],seat=[-.198,.805,0];
  r(hub,seat,.019);
  r(seat,[-.219,.892,0],.014,steel);
  r(lip,[.406,.669,0],.022);
  for(const d of sides){
    const z=.058*d,a=[-.536,.341,z],b=[.536,.341,z];
    r(a,[-.041,.29,z],.012);
    r(a,seat,.009);
    r(a,[-.677,.758,z],.006,iron);
    r(b,[.448,.493,.047*d],.012);
    r([.448,.493,.047*d],[.399,.696,.016*d],.016);
  }
  for(const t of [0,.115]){
    const p=[.061,.326+t,0],q=[.175,.402+t,0];
    r([-.044-.307*t,.299+t,0],p,.014);
    r(p,q,.014);
    r(q,[.409-.263*t,.68+t,0],.014);
  }
  r(lip,[.332,1.012,0],.012,steel);
  for(const d of sides){
    const p=[.315,1.07,d*.179];
    r([.332,1.009,0],p,.012,steel);
    r(p,[.184,1.052,d*.216],.016,iron);
    const h=.292+d*.146;
    r([-.042,.292,.089*d],[-.104,h,.089*d],.01,steel);
    k.box(-.104,h,.134*d,.064,.022,.11,iron);
    k.box(-.104,h,.189*d,.039,.013,.006,0xe68a28);
  }
  k.box(-.279,.318,.067,.544,.094,.023,red);
  k.box(-.283,.324,.08,.478,.008,.004,0xe4cbae);
  k.box(-.048,.297,.073,.157,.146,.03,red);
}

export function* cycle(k,read,block){
  const u=-23.424,v=8.631;
  const a=read(u,v-.536),b=read(u,v+.536);
  const tilt=Math.atan((b-a)/1.072),y=(a+b)*.5;
  block(u+.116,y,v,.545,1.789,1.142);
  const q=frame(k,[u,y,v],90,.192,tilt);
  yield* bicycle(q);
}

// Shared with the bicycle outside Kowon noodle house.
export function* bicycle(q){
  for(const d of sides){wheel(q,d);yield;}
  struts(q);
  q.box(-.216,.886,0,.171,.065,.153,iron);
  q.box(-.107,.908,0,.128,.036,.071,iron);
  for(let i=0;i<5;i++)q.box(-.71+.09*i,.758,0,.016,.018,.191,steel);
  for(const d of sides)q.box(-.516,.759,.087*d,.469,.018,.011,iron);
  for(const d of sides){
    rod(q,[-.321,.758,.087*d],[-.181,.766,.018*d],.008,iron);
    rod(q,[.348,.968,.021*d],[.478,.946,.113*d],.006,iron);
  }
  rod(q,[-.881,.433,0],[-.772,.61,0],.013,iron);
  q.box(-.88,.46,0,.03,.051,.05,0xdb3822);
  yield;
  carrier(q);
}
