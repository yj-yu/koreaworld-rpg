import {bicycle} from './north-parked-bike.js';
import {frame} from './north-kimchaek-kit.js';
import {rod,ring} from './north-moorings.js';

const dust=0xb8baa9,tyre=0x373e40;
const {PI,cos,sin}=Math;

function* roadster(k,land,x,z,angle,paint){
  const {height,block}=land;
  const a=angle*PI/180,c=cos(a),s=sin(a);
  const g=u=>height(x+u*c,z+u*s);
  const pitch=Math.atan((g(.539)-g(-.539))/1.078);
  const q=frame(k,[x,(g(.539)+g(-.539))*.5+.002,z],angle,.104,pitch);
  bicycle(q,()=>0,0,0,paint);
  yield;
  for(const u of [-.539,.539]){
    for(let i=0;i<16;i++){
      const v=j=>[u+.383*cos(j*PI/16),.365+.383*sin(j*PI/16)];
      const a=v(i),b=v(i+1);
      q.face([...a,-.032],[...a,.032],[...b,.032],[...b,-.032],dust);
    }
    rod(q,[u,.365,-.075],[u,.365,.075],.025,dust);
    for(const s of [-1,1])q.box(u,.365,s*.079,.038,.037,.016,tyre);
    yield;
  }
  for(const d of [-1,1]){
    rod(q,[-.636,.802,.105*d],[-.321,.802,.105*d],.014,dust);
    rod(q,[-.539,.368,.056*d],[-.42,.809,.105*d],.009,paint);
    rod(q,[.353,.804,.047*d],[.574,.752,.092*d],.009,dust);
    rod(q,[-.074,.318,.082*d],[-.074-.095*d,.315-.085*d,.127*d],.009,tyre);
    q.box(-.074-.095*d,.315-.085*d,.163*d,.119,.048,.13,tyre);
  }
  for(let i=0;i<6;i++)q.box(-.649+.056*i,.813,0,.017,.014,.218,dust);
  q.box(-.717,.742,0,.052,.067,.093,0xa94832);
  q.box(.408,.743,0,.108,.083,.078,0xc1b99e);
  q.box(.465,.744,0,.023,.059,.066,0xe4d8b4);
  ring(q,-.074,.316,.11,.116,.011);
  block(x,z,1.786,.521,height(x,z)+1.092,undefined,angle);
}
export function* parked(k,land){
  yield* roadster(k,land,-.688,1.713,175,0x64a59c);
  yield* roadster(k,land,13.27,1.364,9,0x7b4650);
}
