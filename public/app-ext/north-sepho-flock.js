// Brown and cream fleeces, the pair in the pen, and the flock on
// the slope are a single local character mesh. No population records.
import {workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {sheep} from './north-sepho-fleece.js';
import {graze} from './north-sepho-graze.js';
import {dye} from './north-sepho-wool.js';
import {worker} from './north-sepho-shirt.js';
import {rake,raking,position} from './north-sepho-rake.js';
import {presence} from './north-sepho-guard.js';

const flock=[
  [-4.572,-5.171,1.052,1.02,3],[-5.313,-4.325,1.045,.614,5],
  [6.578,-6.152,2.67,1,2],[5.382,-4.421,3.774,.941,0],
  [6.024,30.194,2.847,1.018,1],[7.267,30.836,-.32,.948,4],
  [4.161,29.423,2.037,.634,3],[10.313,32.514,1.681,.98,2],
  [6.811,44.923,-2.441,1.052,0],[5.516,46.342,1.731,.983,1],
  [1.872,0,0,1,1,true],[.032,0,0,1,0,true],
  [-2.614,0,0,1,2,true],[-4.36,0,0,1,3,true]
];

export function* pastureFlock(T,scene,site,ground,collider){
  const k=workshop(T),parts=[],sets=[];
  let count=0;
  for(const [i,spot]of [...flock,position].entries()){
    const parent=new T.Object3D(),keys=[];
    function part(id){
      parts.push([i+'/'+id,[0,0,0],k.count,parent]);
      keys.push(id);
    }
    if(spot===position){
      count=parts.length;
      yield* worker(k,part);rake(k,part);
    }else yield* sheep(k,part,spot[4]);
    sets.push({parent,keys,spot});
    yield;
  }
  const {mesh,root,joints}=skinned(T,k,parts,null,'KP Sepho sheep',
    new T.Vector3(4,1.51,24),39);
  function release(){
    mesh.skeleton.dispose();mesh.material.dispose();mesh.geometry.dispose();
  }
  let fitted;
  try{
    yield* dye(mesh.geometry,parts,count);
    fitted=yield* bindActors(T,mesh,0);
  }
  finally{if(!fitted)release();}
  sets.forEach((r,i)=>{
    const {parent,keys,spot}=r;
    const j={};
    for(const name of keys)j[name]=joints[i+'/'+name];
    const floor=i<4?(x,z)=>ground(x,z)+.042:ground;
    r.sample=spot===position?raking(T,j,parent,ground):graze(T,j,parent,floor,spot,i);
  });
  mesh.position.set(site.x,site.y,site.z);mesh.rotation.y=-site.angle*Math.PI/180;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  mesh.visible=false;
  scene.add(mesh);
  const guard=presence(site,sets,collider);
  const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let last=-Infinity,frozen=false;
  return {frame(ms,pos,hour=globalThis.__game?.clockH?.()??12,winter=false){
    if(!pos)return;
    const dx=pos.x-site.x,dz=pos.z-site.z,d=dx*dx+dz*dz;
    const mode=globalThis.__game?.weather?.mode;
    if(winter||hour<7||hour>=17.5||mode==='snow'||mode==='rain'||mode==='storm'||d>(mesh.visible?148:126)**2){
      if(mesh.visible)guard.reset();
      mesh.visible=false;return;
    }
    const hold=!!quiet?.matches;
    if(mesh.visible&&((hold&&frozen)||ms-last<(d<4096?22:84)))return;
    if(!guard.advance(mesh.visible,hold,hold?2.113:ms*.001,dx,dz))return;
    mesh.visible=true;last=ms;frozen=hold;
    root.updateMatrixWorld(true);
  },dispose(){
    guard.reset();
    scene.remove(mesh);globalThis.__koopRest?.discard?.(mesh.geometry);
    release();
  }};
}
