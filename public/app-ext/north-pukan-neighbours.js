// These three figures belong only to the lane. No population or trip
// records are registered. Hide the courtyard work when the pots are bare.
import {workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {seams} from './north-pukan-skirt.js';
import {person} from './north-pukan-coats.js';
import {pupil} from './north-pukan-pupils.js';
import {can,garden} from './north-pukan-water.js';
import {visits} from './north-pukan-visits.js';

export function* neighbours(T,scene,site,track,collider){
  const k=workshop(T),groups=[],cast=[];
  let start;
  for(const i of [2,0,1]){
    const parent=new T.Object3D(),keys=[];
    const part=key=>{
      groups.push([i+'/'+key,[0,0,0],k.count,parent]);
      keys.push(key);
    };
    yield* person(k,part,i);
    if(i===2){
      can(k,part);start=k.count;
    }
    cast.push({i,parent,keys});
    yield;
  }
  const {mesh,root,joints}=skinned(T,k,groups,null,'KP Pukan neighbours',
    new T.Vector3(0,.75,0),28);
  function release(){
    mesh.skeleton.dispose();mesh.geometry.dispose();mesh.material.dispose();
  }
  let show;
  try{
    seams(mesh,groups);
    show=yield* bindActors(T,mesh,start);
  }
  finally{if(!show)release();}
  for(const member of cast){
    const {i,parent,keys}=member,j={};
    for(const key of keys)j[key]=joints[i+'/'+key];
    member.pose=i===2?garden(T,j,parent,site):pupil(T,j,parent,track,i);
  }
  mesh.position.set(site.x,site.y,site.z);mesh.rotation.y=-site.angle*Math.PI/180;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  mesh.visible=false;
  scene.add(mesh);
  const poses=visits(site,collider,cast);
  const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let last=-Infinity,frozen=false,visible=false,hadLeaves;
  return {frame(ms,pos,hour=globalThis.__game?.clockH?.()??12,growing=true){
    const dx=pos.x-site.x,dz=pos.z-site.z,d=dx*dx+dz*dz;
    const weather=globalThis.__game?.weather?.mode;
    if(d>(visible?96:84)**2||hour<7||hour>=17.75||
        weather==='rain'||weather==='snow'||weather==='storm'){
      if(visible)poses.reset();
      visible=mesh.visible=false;
      return;
    }
    const hold=!!quiet?.matches;
    if(visible&&growing===hadLeaves&&(hold&&frozen||ms-last<(d<1296?22:76)))return;
    const {yard,room}=poses.advance(ms,hold,dx,dz,growing);
    show(yard,room?1:0);root.updateMatrixWorld(true);
    frozen=hold&&room&&(yard||!growing);
    visible=true;last=ms;hadLeaves=growing;
  },dispose(){
    poses.reset();
    scene.remove(mesh);globalThis.__koopRest?.discard?.(mesh.geometry);release();
  }};
}
