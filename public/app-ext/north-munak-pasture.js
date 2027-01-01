import {workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {visibility} from './north-munak-visibility.js';
import {worker} from './north-munak-coat.js';
import {round} from './north-munak-round.js';
import {carry} from './north-munak-carry.js';
import {cattle,grazing} from './north-munak-grazing.js';

const {sin,cos,min,hypot,PI}=Math;
export function* pasture(T,scene,site,land,ground){
  const k=workshop(T),parts=[];
  const stock=yield* cattle(k,parts,T);
  yield* worker(k,parts);
  const {root,mesh,joints}=skinned(T,k,parts,null,'KP Munak pasture',
    new T.Vector3(0,1,23),27.27);
  function release(){
    mesh.geometry.dispose();mesh.material.dispose();mesh.skeleton.dispose();
  }
  let alpha;
  try{alpha=yield* bindActors(T,mesh,0);}
  finally{if(!alpha)release();}
  const {x,y,z,angle}=site,r=angle*PI/180,c=cos(r),s=sin(r);
  mesh.position.set(x,y,z);
  mesh.rotation.y=-r;mesh.matrixAutoUpdate=false;mesh.updateMatrix();
  const show=visibility(mesh,stock),walk=carry(T,joints,ground);
  const steps=stock.map(animal=>grazing(T,animal,joints,land));
  mesh.visible=false;scene.add(mesh);
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let last=-1e5,held=false,working=false;
  function frame(ms,pos,light=12,harvest){
    if(!pos||light<6.5||light>=18.5){mesh.visible=false;return;}
    const u=(pos.x-x)*c+(pos.z-z)*s,v=(pos.z-z)*c-(pos.x-x)*s;
    const d=hypot(u-3,v-25);
    if(d>89){mesh.visible=false;return;}
    const fixed=!!still?.matches;
    const path=harvest?round(ms,fixed):null;
    const changed=!mesh.visible||fixed!==held||working!==harvest;
    show(u,v,min(1,(89-d)/18),path);
    if(!changed&&(fixed||ms>=last&&ms-last<(d<23?15:d>49?103:39)))return;
    if(path)walk(path);
    last=ms;held=fixed;working=harvest;
    for(const step of steps)step(fixed?2.77:ms*.001);
    root.updateMatrixWorld(true);
  }
  return {frame,hide(){mesh.visible=false;},dispose(){
    scene.remove(mesh);
    globalThis.__koopRest?.discard?.(mesh.geometry);
    release();
  }};
}
