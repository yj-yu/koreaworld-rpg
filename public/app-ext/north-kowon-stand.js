import {skinned} from './north-pedestrian.js';
import {workshop} from './north-display-kit.js';
import {serve,period} from './north-kowon-serve.js';
import {vendor} from './north-kowon-vendor.js';
import {white} from './north-kowon-print.js';

export function* stand(T,scene,point,map){
  const k=workshop(T,256,white),parts=[];
  yield* vendor(k,key=>parts.push([key,[0,0,0],k.count]));
  const {mesh,root,joints}=skinned(T,k,parts,map,'KP Kowon vendor',
    new T.Vector3(0,.896,-.516),1.33);
  mesh.geometry.deleteAttribute('normal');
  mesh.material.flatShading=true;mesh.material.alphaHash=false;
  const {x,z,y,angle}=point;
  mesh.rotation.y=-angle*Math.PI/180;
  mesh.position.set(x,y,z);
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  mesh.visible=false;
  const act=serve(T,joints);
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
