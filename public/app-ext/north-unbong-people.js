import {footprint,workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {resident} from './north-unbong-apron.js';
import {board} from './north-unbong-kimchi.js';
import {kneading} from './north-unbong-motion.js';

const {PI,sin,cos,hypot}=Math;
export const matX=-8.137,matZ=13.743;

export function* gathering(T,scene,site,land,collider){
  const k=workshop(T),parts=[['board',[0,0,0],0]];
  yield* board(k);
  const peopleStart=k.count;
  const bodies=[new T.Object3D(),new T.Object3D()];
  for(const i of [0,1]){
    const add=id=>parts.push([i+id,[0,0,0],k.count,bodies[i]]);
    yield* resident(k,add,i);
  }
  const {root,mesh,joints}=skinned(T,k,parts,null,'KP Unbong kimchi',
    new T.Vector3(0,.421,0),2.035);
  function release(){
    mesh.geometry.dispose();mesh.material.dispose();mesh.skeleton.dispose();
  }
  let fade;
  try{fade=yield* bindActors(T,mesh,peopleStart);}
  finally{if(!fade)release();}
  const people=bodies.map((b,j)=>kneading(T,joints,b,j));
  const r=site.angle*PI/180,c=cos(r),s=sin(r);
  const x=site.x+matX*c-matZ*s,z=site.z+matX*s+matZ*c;
  mesh.position.set(x,site.y+land.ground(matX,matZ)+.153,z);
  mesh.rotation.y=-r;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  mesh.visible=false;
  scene.add(mesh);
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let last=-Infinity,frozen;
  const block=[footprint({x,z,y:mesh.position.y-.232,angle:site.angle},
    1.487,-1.044,1.044,1.27)];
  let present=false;
  function hide(){
    if(present)collider?.removeExtra(block);
    mesh.visible=present=false;
  }
  function frame(ms,pos){
    if(!pos)return hide();
    const a=Math.abs((pos.x-x)*c+(pos.z-z)*s);
    const b=Math.abs((pos.z-z)*c-(pos.x-x)*s);
    const d=hypot(Math.max(0,a-1.495),Math.max(0,b-1.061));
    // Keep the front path walkable even when a season or the
    // weather changes with the player standing on this spot.
    if(d>92||a<1.489&&b<1.047||!present&&d<.534)return hide();
    if(!present){
      collider?.addExtra(block);
      present=true;
    }
    const reduced=!!still?.matches;
    const change=!mesh.visible||frozen!==reduced||!reduced&&(
      ms<last||ms-last>=(d<22?16:d<43?35:64));
    fade(true,Math.max(0,Math.min(1,(83-d)/15)));
    if(!mesh.visible||!change)return;
    frozen=reduced;last=ms;
    for(const fold of people)fold(reduced?1.951:ms*.001);
    root.updateMatrixWorld(true);
  }
  return {frame,hide,dispose(){
    hide();scene.remove(mesh);globalThis.__koopRest?.discard?.(mesh.geometry);release();
  }};
}
