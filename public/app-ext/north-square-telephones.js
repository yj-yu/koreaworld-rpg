import { workshop,footprint } from './north-display-kit.js';
import { blank,grain } from './north-square-letters.js';
import { bench,height,mid } from './north-square-counter.js';
import { shellAt,receiver } from './north-square-shell.js';
import { cord } from './north-square-lead.js';
import { rotary,keypad } from './north-square-dial.js';

export function createScenery({T,scene,sites:[site],collider}){
  const k=workshop(T,128,blank);
  bench(k);
  for(let i=0;i<3;i++){
    k.place((i-1)*.342,height,mid+(i===1?-.017:.014),[3.71,1.435,-4.17][i]);
    shellAt(k,i);receiver(k,i);
    cord(k,i===1);
    if(i===2)keypad(k);
    else rotary(k,i);
  }
  const map=grain(T);
  const mesh=new T.Mesh(k.finish(),new T.MeshStandardMaterial({vertexColors:true,map,roughness:.36,metalness:.053}));
  mesh.name='KP square telephones';
  mesh.rotation.y=-site.angle*Math.PI/180;
  mesh.position.set(site.x,site.y,site.z);
  mesh.receiveShadow=true;mesh.castShadow=true;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  const boxes=[footprint(site,.821,.04,.614,1.206)];
  collider?.addExtra(boxes);scene.add(mesh);
  let closed=false;
  return {dispose(){
    if(closed)return;
    closed=true;
    collider?.removeExtra(boxes);mesh.removeFromParent();
    map?.dispose();mesh.material.dispose();mesh.geometry.dispose();
  }};
}
