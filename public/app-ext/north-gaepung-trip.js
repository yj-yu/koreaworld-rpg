// One draw for the person, animal, cart, load, harness and line.
// They follow the track without entering the traffic or NPC lists.
import {workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {animal} from './north-gaepung-cattle.js';
import {team} from './north-gaepung-gait.js';
import {wagon,drive} from './north-gaepung-cart.js';
import {freight} from './north-gaepung-freight.js';
import {handler} from './north-gaepung-handler.js';
import {lead} from './north-gaepung-lead.js';

const {cos,sin,min,PI,abs}=Math;
export const speed=3/3.6;
const lane=-.121,span=81;

export function* passage(T,scene,site,laneY){
  const k=workshop(T),joints=[];
  const part=(key,parent,at=[0,0,0])=>joints.push([key,at,k.count,parent]);
  const skull=new T.Object3D();
  const nose=yield* animal(k,part,skull);
  yield* wagon(k,part);
  freight(k);
  yield;
  yield* handler(k,part);
  const {mesh,root,joints:j}=skinned(T,k,joints,null,'KP Gaepung harvest cart',
    new T.Vector3(0,1,0),span+5);
  const release=()=>{
    mesh.skeleton.dispose();mesh.geometry.dispose();mesh.material.dispose();
  };
  let packed;
  try{packed=yield* bindActors(T,mesh,0);}
  finally{if(!packed)release();}
  const gait=team(T,j,skull,nose),wheel=drive(T,j),walk=lead(T,j);
  const angle=site.angle*PI/180,c=cos(angle),s=sin(angle);
  mesh.position.set(site.x,site.y,site.z);mesh.rotation.y=-angle;
  mesh.matrixAutoUpdate=false;mesh.updateMatrix();
  mesh.visible=false;scene.add(mesh);
  const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let start,last=-Infinity,held=false;
  const road=(x,z)=>laneY(root.position.x+x,lane+z);
  function frame(ms,pos,hour=globalThis.__game?.clockH?.()??12){
    const weather=globalThis.__game?.weather?.mode;
    if(!pos||hour<6.73||hour>=18.25||weather==='rain'||weather==='storm'||weather==='snow'){
      mesh.visible=false;return;
    }
    start??=ms;
    const d=quiet?.matches?-1.694:((ms-start)*.001*speed+span-1.694)%(span*2)-span;
    const dx=pos.x-site.x+d*c+lane*s,dz=pos.z-site.z+d*s-lane*c;
    const r=dx*dx+dz*dz;
    if(r>12100){mesh.visible=false;return;}
    if(mesh.visible&&(ms-last<(r<576?16:r<2809?38:72)||held&&quiet?.matches))return;
    last=ms;held=!!quiet?.matches;
    root.position.set(-d,0,lane);
    const {ring,beam}=gait(road,d);
    wheel(road,d,beam);
    walk(road,d,ring);
    root.updateMatrixWorld(true);
    mesh.material.opacity=min(1,(span-abs(d))*.138,(12100-r)*.00031);
    mesh.visible=true;
  }
  return {frame,dispose(){
    scene.remove(mesh);
    globalThis.__koopRest?.discard?.(mesh.geometry);
    release();
  }};
}
