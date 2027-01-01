import {workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {cart} from './north-hamhung-cart.js';
import {axle} from './north-hamhung-roll.js';
import {porter,shirt} from './north-hamhung-porters.js';
import {coat} from './north-hamhung-coats.js';
import {rig} from './north-hamhung-push.js';
import {rounds} from './north-hamhung-rounds.js';

export function* pair(T,scene,site,land){
  const k=workshop(T),slots=[];
  const crew=[0,1].map(i=>{
    const body=new T.Object3D(),keys=[];
    const add=key=>{
      keys.push(key);slots.push([i+key,[0,0,0],k.count,body]);
    };
    return {body,keys,add};
  });
  for(const i of [0,1])yield* shirt(k,crew[i].add,i);
  const common=k.count;
  yield* cart(k,key=>slots.push([key,[0,0,0],k.count]));
  for(const i of [0,1])yield* porter(k,crew[i].add,i);
  const warm=k.count;
  for(const i of [0,1])yield* coat(k,crew[i].add,i);
  const {mesh,root,joints}=skinned(T,k,slots,null,'KP Hamhung porters',
    new T.Vector3(0,1.002,6.5),28);
  const g=mesh.geometry,cut=g.index.array.indexOf(warm);
  const start=g.index.array.indexOf(common);
  function release(){
    g.dispose();mesh.material.dispose();mesh.skeleton.dispose();
  }
  let frame;
  try{
    const fade=yield* bindActors(T,mesh,0);
    const bed=joints.bed;
    bed.add(joints['wheel1'],joints['wheel-1']);
    const cart=axle(bed,joints,land.height);
    const pair=crew.map(({body,keys},i)=>{
      const arms=Object.fromEntries(keys.map(n=>[n,joints[i+n]]));
      return rig(T,i,body,arms,land.height);
    });
    function show(k,cold){
      fade(false,k);
      if(cold)g.setDrawRange(start,g.index.count-start);
      else g.setDrawRange(0,cut);
    }
    frame=rounds(site,mesh,root,show,cart,pair);
  }finally{
    if(!frame)release();
  }
  mesh.position.set(site.x,site.y,site.z);
  mesh.rotation.y=-site.angle*Math.PI/180;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;mesh.visible=false;
  scene.add(mesh);
  return {frame,dispose(){
    scene.remove(mesh);
    globalThis.__koopRest?.discard?.(g);release();
  }};
}
