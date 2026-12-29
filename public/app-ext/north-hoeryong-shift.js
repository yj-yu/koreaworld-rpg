import {skinned} from './north-pedestrian.js';
import {workshop} from './north-display-kit.js';
import {bindActors} from './north-rigid-skin.js';
import {sill} from './north-hoeryong-pavement.js';
import {stove} from './north-hoeryong-kitchen.js';
import {prepare} from './north-hoeryong-chef.js';
import {knead} from './north-hoeryong-knead.js';
import {shoppers} from './north-hoeryong-guests.js';
import {errands} from './north-hoeryong-errands.js';

// Two independent opening times in one set of bones. The rider passes
// outside. The cook and the removable parts of the press stay together.
export function* shift(T,scene,site,deck,collider){
  const k=workshop(T),groups=[];
  const visit=yield* shoppers(T,k,groups,site,deck,collider);
  const lastVisitor=k.count;
  const bench=new T.Object3D();
  yield* prepare(k,name=>groups.push([name,[0,0,0],k.count,bench]));
  const first=k.count,travel=yield* errands(T,k,groups,site,deck);
  const {mesh,root,joints}=skinned(T,k,groups,null,'KP Hoeryong shift',
    new T.Vector3(-6,1,-13),127);
  const visitors=mesh.geometry.index.array.indexOf(lastVisitor);
  const release=()=>{
    mesh.skeleton.dispose();mesh.material.dispose();mesh.geometry.dispose();
  };
  let show;
  try{show=yield* bindActors(T,mesh,first);}
  finally{if(!show)release();}
  const cook=knead(T,joints),ride=travel(joints);
  visit.seat();
  bench.position.set(0,sill,stove);
  const a=site.angle*Math.PI/180;
  const x=site.x-stove*Math.sin(a),z=site.z+stove*Math.cos(a);
  mesh.position.set(site.x,site.y,site.z);
  mesh.rotation.y=-a;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  mesh.visible=false;
  scene.add(mesh);
  const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let talking=false,indoor=false,held=false,opacity=0,last=-Infinity;
  return {frame(ms,pos,hour=globalThis.__game?.clockH?.()??12){
    if(!pos)return;
    const d=(pos.x-x)**2+(pos.z-z)**2;
    const open=hour>=10.5&&hour<19&&d<(indoor?68:52)**2;
    const passing=ride(ms,pos,hour);
    let change=passing!=null;
    if(change)opacity=passing;
    if(indoor!==open){
      indoor=open;last=-Infinity;change=true;
    }
    const outside=visit.shown(open,pos);
    if(talking!==outside){talking=outside;change=true;last=-Infinity;}
    if(change){
      show(indoor,opacity);
      const g=mesh.geometry;
      if(indoor&&!outside)g.setDrawRange(visitors,g.drawRange.count-visitors);
    }
    if(indoor&&ms-last>=(d<239?22:96)&&(!quiet?.matches||!held||last===-Infinity)){
      held=!!quiet?.matches;
      const t=held?2.442:ms*.001;
      cook(t);
      if(talking)visit.chat(joints,t);
      last=ms;change=true;
    }
    if(change&&mesh.visible)root.updateMatrixWorld(true);
  },dispose(){
    visit.dispose();scene.remove(mesh);
    globalThis.__koopRest?.discard?.(mesh.geometry);
    release();
  }};
}
