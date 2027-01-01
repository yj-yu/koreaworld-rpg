import {skinned} from './north-pedestrian.js';
import {workshop} from './north-display-kit.js';
import {water,period} from './north-unhung-water.js';
import {pump,wand} from './north-unhung-pump.js';
import {uniform} from './north-unhung-apron.js';
import {white} from './north-unhung-rubber.js';

export function* attendant(T,scene,point,ground){
  const k=workshop(T,256,white),parts=[];
  const add=key=>parts.push([key,[0,0,0],k.count]);
  yield* uniform(k,add,pump);
  wand(k,add);
  const {mesh,root,joints}=skinned(T,k,parts,null,'KP Unhung attendant',
    new T.Vector3(0,.841,.211),1.33);
  mesh.geometry.deleteAttribute('normal');mesh.geometry.deleteAttribute('uv');
  mesh.material.flatShading=true;mesh.material.alphaHash=false;
  const {x,z,y,angle}=point;
  mesh.rotation.y=-angle*Math.PI/180;
  mesh.position.set(x,y,z);
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  mesh.visible=false;
  const act=water(T,joints,ground);
  const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let last=-Infinity,held;
  scene.add(mesh);
  function frame(ms,d2){
    if(d2>9216){mesh.visible=false;return;}
    const still=!!motion?.matches;
    if(mesh.visible&&held===still&&(still||ms>=last&&ms-last<(d2>2025?112:d2>676?49:22)))return;
    held=still;last=ms;mesh.visible=true;
    act(still?1.379:ms*.001%period);
    root.updateMatrixWorld(true);
  }
  return {frame,close(){mesh.visible=false;},dispose(){
    scene.remove(mesh);
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.skeleton.dispose();mesh.geometry.dispose();mesh.material.dispose();
  }};
}
