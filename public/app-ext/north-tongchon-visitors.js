import {workshop} from './north-display-kit.js';
import {bindActors} from './north-rigid-skin.js';
import {skinned} from './north-pedestrian.js';
import {shopper} from './north-tongchon-dress.js';
import {pleats} from './north-tongchon-skirt.js';
import {passing} from './north-tongchon-route.js';
import {byDoor,watchDoor} from './north-tongchon-neighbours.js';
import {sight} from './north-tongchon-sight.js';
import {steps} from './north-tongchon-steps.js';

const {cos,sin,min,hypot,PI}=Math;
export function* visitors(T,scene,site,ground){
  const parts=[],k=workshop(T);
  const add=name=>parts.push([name,[0,0,0],k.count]);
  yield* shopper(k,add);
  pleats(k,add);yield;
  yield* byDoor(k,add);
  const {root,mesh,joints}=skinned(T,k,parts,null,'KP Tongchon shoppers',
    new T.Vector3(-1,1,10),17.706);
  function release(){
    mesh.material.dispose();mesh.geometry.dispose();mesh.skeleton.dispose();
  }
  let opacity;
  try{opacity=yield* bindActors(T,mesh,0);}
  finally{if(!opacity)release();}
  const {x,y,z,angle}=site,r=angle*PI/180,c=cos(r),s=sin(r);
  const walk=steps(T,joints,mesh,ground),show=sight(mesh);
  mesh.position.set(x,y,z);mesh.rotation.y=-r;
  mesh.visible=false;mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  scene.add(mesh);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let last=-Infinity,fixed;
  function frame(ms,pos,hour){
    if(hour<7||hour>=18.5||!pos){mesh.visible=false;return;}
    const u=(pos.x-x)*c+(pos.z-z)*s,v=(pos.z-z)*c-(pos.x-x)*s;
    const d=hypot(u+1,v-10);
    if(d>91){mesh.visible=false;return;}
    const still=!!reduced?.matches;
    const step=passing(ms,still),[a,b]=step.point;
    const update=!mesh.visible||fixed!==still||(!still&&
      (ms<last||ms-last>=(d<19?15:d<50?37:95)));
    show(u,v,a,b,min(1,(91-d)/17));
    if(!mesh.visible||!update)return;
    last=ms;fixed=still;
    walk(step);watchDoor(joints,still?1.8:ms*.001);root.updateMatrixWorld(true);
  }
  return {frame,hide(){mesh.visible=false;},dispose(){
    scene.remove(mesh);globalThis.__koopRest?.discard?.(mesh.geometry);
    release();
  }};
}
