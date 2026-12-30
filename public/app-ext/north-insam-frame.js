// Offset the outer braces to leave the aisle clear.
import {timber,log} from './north-insam-paint.js';
import {pole} from './north-insam-beds.js';

const wood=0x583826;
export function rail(k,a,b,w,tone=wood,art=log){
  const [x,y,z]=a,[u,h,v]=b;
  const px=w*(v-z)/Math.hypot(v-z,u-x);
  const pz=w*(x-u)/Math.hypot(v-z,u-x);
  const p=[x+px,y,z+pz],q=[x-px,y,z-pz],r=[u+px,h,v+pz],s=[u-px,h,v-pz];
  k.face([x,y-w,z],[u,h-w,v],[u,h+w,v],[x,y+w,z],tone,art,.8);
  k.face(q,s,r,p,tone,art);
}

export function post(k,x,v,y,h,edge,close){
  const z=v+.815*edge,w=.048,dx=.038*edge,u=x+dx;
  const b=y-.282;
  k.face([x-w,b,z],[x+w,b,z],[u+w,h,z],[u-w,h,z],0xc8bbaa,timber,.711);
  k.face([x,b,z+w],[x,b,z-w],[u,h,z-w],[u,h,z+w],0xe9dcc4,timber,.63);
  if(!close)return;
  k.box(u,h-.11,z,.087,.045,.109,wood);
  k.face([x-.04,b,z+w],[x-.04,b,z-w],[u-.03,h,z-w],[u-.03,h,z+w],
    0xc2b095,timber);
}

export function truss(k,read,i,x,v,close){
  const floor=read(x,v),h=floor+pole(x,i);
  const low=h-.572;
  post(k,x,v,floor,h,1,close);
  post(k,x,v,floor,low,-1,close);
  if(close){
    rail(k,[x,low-.022,v-1.127],[x,h+.039,v+1.052],.053,0xf8eed0,timber);
    rail(k,[x,low-.446,v+.826],[x,low+.301,v-.712],.036,0xe3d9bf);
  }
}
