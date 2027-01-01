import {workshop} from './north-display-kit.js';
import {bindActors} from './north-rigid-skin.js';
import {skinned} from './north-pedestrian.js';
import {tray} from './north-changsonggak-bread.js';
import {baker} from './north-changsonggak-apron.js';
import {service} from './north-changsonggak-serve.js';

const {min,max,hypot,cos,sin,PI}=Math;
function shut(k){
  const dark=0x3c595d,iron=0x5e7976;
  for(let j=0;j<11;j++){
    const h=.871+.113*j;
    k.box(0,h,1.051,3.314,.115,.054,iron);
    k.box(0,h+.054,1.074,3.312,.012,.023,dark);
  }
  for(const s of [-1,1]){
    k.box(s*1.644,1.424,0,.062,1.288,2.097,iron);
    k.box(s*1.641,1.435,1.067,.069,1.335,.074,dark);
  }
  k.box(0,1.431,-1.033,3.293,1.294,.052,iron);
  k.box(0,1.121,1.118,.357,.051,.092,0xb4b5a9);
}

export function* seller(T,scene,site,counter){
  const groups=[],k=workshop(T);
  const add=id=>groups.push([id,[0,0,0],k.count]);
  add('shutter');shut(k);
  const first=k.count;
  yield* baker(k,add);
  add('tray');tray(k);yield;
  const {mesh,joints,root}=skinned(T,k,groups,null,'KP bread counter',
    new T.Vector3(0,1.161,0),2.385);
  function release(){
    mesh.geometry.dispose();mesh.material.dispose();mesh.skeleton.dispose();
  }
  let opacity;
  try{opacity=yield* bindActors(T,mesh,first);}
  finally{if(!opacity)release();}
  const r=site.angle*PI/180,c=cos(r),s=sin(r);
  const x=site.x+counter.x*c-counter.z*s,z=site.z+counter.z*c+counter.x*s;
  mesh.position.set(x,site.y+counter.y,z);
  mesh.rotation.y=-r-counter.angle*PI/180;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  mesh.visible=false;scene.add(mesh);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let last=-Infinity,frozen,closed=false;
  const draw=service(T,joints);
  function frame(ms,pos){
    if(!pos){mesh.visible=false;return;}
    const d=hypot(pos.x-x,pos.z-z);
    if(closed){
      opacity(d<130,0);
      return;
    }
    const still=!!reduced?.matches;
    const update=!mesh.visible||still!==frozen||!still&&(
      ms<last||ms-last>=(d<13?14:d<35?32:71));
    opacity(false,max(0,min(1,(84-d)/17,(d-.469)/.68)));
    if(!update||!mesh.visible)return;
    last=ms;frozen=still;
    draw(still?2.181:ms*.001);
    root.updateMatrixWorld(true);
  }
  return {frame,close(next){
    if(closed===next)return;
    closed=next;mesh.visible=false;
  },dispose(){
    scene.remove(mesh);globalThis.__koopRest?.discard?.(mesh.geometry);
    release();
  }};
}
