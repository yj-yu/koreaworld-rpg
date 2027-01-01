import {workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {roadster,steering,wheel,crank} from './north-sabong-roadster.js';
import {commuter} from './north-sabong-jacket.js';
import {cycling} from './north-sabong-pedals.js';
import {speed,ride} from './north-sabong-circuit.js';

const {cos,sin,min,max,hypot,PI}=Math;
export function* cyclist(T,scene,site,ground){
  const parts=[],k=workshop(T);
  const add=name=>parts.push([name,[0,0,0],k.count]);
  add('frame');roadster(k);yield;
  add('fork');steering(k);yield;
  add('front');wheel(k);yield;
  add('rear');wheel(k);yield;
  add('spindle');crank(k);
  yield* commuter(k,add);
  const {mesh,joints,root}=skinned(T,k,parts,null,'KP Sabong cyclist',
    new T.Vector3(-6,1,17),38);
  function release(){
    mesh.skeleton.dispose();
    mesh.material.dispose();
    mesh.geometry.dispose();
  }
  let opacity;
  try{
    opacity=yield* bindActors(T,mesh,0);
  }finally{
    if(!opacity)release();
  }
  const apply=cycling(T,root,joints,ground);
  const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const {x,y,z,angle}=site,a=angle*PI/180,c=cos(a),d=sin(a);
  mesh.position.set(x,y,z);mesh.rotation.y=-a;
  mesh.visible=false;mesh.matrixAutoUpdate=false;mesh.updateMatrix();
  scene.add(mesh);
  let last=-Infinity,fixed,alpha;
  function frame(ms,pos,hour){
    const weather=globalThis.__game?.weather?.mode;
    if(!pos||hour<6||hour>=18||weather==='snow'||weather==='rain'||weather==='storm'){
      mesh.visible=false;return;
    }
    const u=(pos.x-x)*c+(pos.z-z)*d,v=(pos.z-z)*c-(pos.x-x)*d;
    if((u+6)**2+(v-17)**2>105**2){mesh.visible=false;return;}
    const still=!!motion?.matches;
    const s=still?17:ms*.001*speed+14;
    const point=ride(s),rx=u-point.u,rz=v-point.v;
    const along=rx*cos(point.a)+rz*sin(point.a);
    const across=rz*cos(point.a)-rx*sin(point.a);
    const clearance=hypot(across,along-max(-.41,min(1.474,along)));
    const fade=min(1,(clearance-.665)/.497,(71-clearance)/14);
    if(fade<=0){mesh.visible=false;return;}
    const update=!mesh.visible||fixed!==still||(!still&&
      (ms<last||ms-last>=(clearance>38?97:clearance>18?43:15)));
    if(!mesh.visible||fade!==alpha){
      alpha=fade;
      opacity(false,fade);
    }
    if(update){
      last=ms;fixed=still;
      apply(s,point,still);
    }
  }
  return {frame,dispose(){
    scene.remove(mesh);
    globalThis.__koopRest?.discard?.(mesh.geometry);
    release();
  }};
}
