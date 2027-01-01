import {deliveries} from './north-ragwon-delivery.js';
import {workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {cutter,equipment,planks} from './north-ragwon-cutter.js';
import {hand} from './north-ragwon-deckhand.js';
import {float} from './north-ragwon-nets.js';
import {haul,ride} from './north-ragwon-haul.js';

const delta=94.16;
export function* vessel(T,scene,site,block,deck,collider,land){
  const k=workshop(T),groups=[],crew=[];
  const hull=new T.Object3D();
  const part=(name,parent)=>groups.push([name,[0,0,0],k.count,parent]);
  part('craft',hull);
  yield* cutter(k);
  yield* equipment(k);
  for(const id of ['fore','aft']){
    part(id,null);
    k.box(0,.5,0,.04,1,.04,0x9b865f);
  }
  const buoys=[];
  for(let i=0;i<20;i++){
    const id='float'+i;
    buoys.push(id);part(id,null);float(k);
    if(i%5===4)yield;
  }
  const split=k.count;
  for(let i=0;i<2;i++){
    const parent=new T.Object3D(),keys=[];
    hull.add(parent);
    yield* hand(k,key=>{
      keys.push(key);part(i+'/'+key,parent);
    },i);
    crew.push({parent,keys});
  }
  const cart=k.count;
  const move=yield* deliveries(T,k,part,site,deck,collider,delta);
  const {mesh,joints,root}=skinned(T,k,groups,null,'KP Ragwon launch',new T.Vector3(7,0,-2),46);
  const first=mesh.geometry.index.array.indexOf(cart);
  function release(){
    mesh.skeleton.dispose();mesh.geometry.dispose();mesh.material.dispose();
  }
  let show;
  try{show=yield* bindActors(T,mesh,split);}
  finally{if(!show)release();}
  const floats=buoys.map((key,i)=>{
    const float=joints[key];
    float.position.set(23-i*2.5,0,13+.191*i+.863*Math.sin(i*.414));
    return float;
  });
  const sway=ride(T,hull,joints.aft,joints.fore,floats,delta,land);
  const route=move(joints);
  const handlers=crew.map(({parent,keys},i)=>{
    const j={};
    for(const key of keys)j[key]=joints[i+'/'+key];
    parent.position.set(i?-1.731:.153,planks,-.885);
    parent.rotation.y=Math.PI;
    return haul(T,j,i);
  });
  mesh.position.set(site.x,0,site.z+delta);
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  mesh.visible=false;
  block(-.34,-1,delta,10.84,3.38,2.557);
  block(5.655,-1,delta,1.689,1.331,2.761);
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  scene.add(mesh);
  let last=-Infinity,rest,working;
  function frame(ms,pos,hour=globalThis.__game?.clockH?.()??12){
    const dx=pos.x-site.x,dz=pos.z-site.z-delta,d2=dx*dx+dz*dz;
    const weather=globalThis.__game?.weather?.mode;
    const open=d2<12100&&hour>=7&&hour<17.5&&
      weather!=='storm'&&weather!=='snow'&&weather!=='rain';
    const calm=!!still?.matches||d2>14400;
    if(rest===calm&&working===open&&ms>=last&&((calm&&!open)||ms-last<(d2>3600?61:23)))return;
    last=ms;rest=calm;working=open;
    sway(ms*.001,calm);
    if(open)for(const pose of handlers)pose(calm?2.82:ms*.001);
    const passing=route.advance(ms,pos,calm,open);
    show(true,open?1:0);
    if(open&&!passing)mesh.geometry.setDrawRange(0,first);
    root.updateMatrixWorld(true);
  }
  return {frame,dispose(){
    route.reset();scene.remove(mesh);globalThis.__koopRest?.discard?.(mesh.geometry);release();
  }};
}
