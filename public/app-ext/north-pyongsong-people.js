import {workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {barrow} from './north-pyongsong-barrow.js';
import {person} from './north-pyongsong-limbs.js';
import {luggage} from './north-pyongsong-satchel.js';
import {waiting} from './north-pyongsong-wait.js';
import {paving,travel} from './north-pyongsong-lane.js';
import {porter} from './north-pyongsong-haul.js';
import {operate} from './north-pyongsong-clock.js';

export function* loading(T,scene,site,ground){
  const k=workshop(T),groups=[],parts=[];
  for(let i=-1;i<6;i++){
    const body=new T.Object3D(),keys=[];
    parts.push({body,keys,index:groups.length});
    const add=key=>{
      keys.push(key);groups.push([i+key,[0,0,0],k.count,body]);
    };
    if(i<0)yield* barrow(k,add);
    else{
      yield* person(k,add,i);
      yield* luggage(k,add,i);
    }
  }
  const {root,joints,mesh}=skinned(T,k,groups,null,'KP Pyongsong travellers',
    new T.Vector3(0,.92,5.33),12.14);
  function release(){
    mesh.geometry.dispose();mesh.material.dispose();mesh.skeleton.dispose();
  }
  let ready=false;
  try{
    yield* bindActors(T,mesh,0);
    const level=paving(ground);
    for(const [n,p] of parts.entries()){
      const i=n-1,q=Object.fromEntries(p.keys.map(key=>[key,joints[i+key]]));
      p.pose=i<0?travel(q,p.body,ground):i<2?porter(T,i,q,p.body,level):
        waiting(T,q,p.body,i,level);
    }
    const show=operate(parts,site,root,mesh);
    mesh.position.set(site.x,site.y,site.z);mesh.rotation.y=-site.angle*Math.PI/180;
    mesh.matrixAutoUpdate=false;mesh.visible=false;mesh.updateMatrix();
    scene.add(mesh);ready=true;
    return {show,dispose(){
      scene.remove(mesh);globalThis.__koopRest?.discard?.(mesh.geometry);release();
    }};
  }finally{if(!ready)release();}
}
