import {drifts} from './north-jangja-drifts.js';
import {pause} from './north-jangja-bench.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {workshop} from './north-display-kit.js';
import {swept,scoring} from './north-jangja-etch.js';
import {markers} from './north-jangja-markers.js';
import {racers} from './north-jangja-course.js';
import {dress} from './north-jangja-racers.js';
import {pacer} from './north-jangja-lean.js';
import {neighbor,clap,spectators} from './north-jangja-cheer.js';

export function* heat(T){
  const kit=workshop(T),parts=[['ice',[0,0,0],0]],crew=[];
  yield* swept(kit);
  yield* scoring(kit);
  yield* drifts(kit);
  yield* markers(kit);
  const first=kit.count;
  parts.push(['stool',[0,0,0],first]);
  yield* pause(kit);
  for(let i=0;i<racers.length+spectators.length;i++){
    const group=new T.Object3D(),start=parts.length;
    const add=key=>parts.push([i+'/'+key,[0,0,0],kit.count,group]);
    if(i<racers.length)yield* dress(kit,add,i);
    else yield* neighbor(kit,add,i-racers.length);
    crew.push({group,start,end:parts.length});
  }
  const {mesh,joints,root}=skinned(T,kit,parts,null,'KP Jangja winter',
    new T.Vector3(-51,1.5,96),48);
  const g=mesh.geometry;
  function release(){
    globalThis.__koopRest?.discard?.(g);
    mesh.skeleton.dispose();
    g.dispose();
    mesh.material.dispose();
  }
  let ok=false;
  try{
    const draw=yield* bindActors(T,mesh,first);
    // Welding removes enough duplicate points for short indices.
    if(g.attributes.position.count<65535&&g.index.array instanceof Uint32Array){
      g.setIndex(new T.BufferAttribute(new Uint16Array(g.index.array),1));
      yield;
    }
    for(const [i,m] of crew.entries()){
      const j={};
      for(let v=m.start;v<m.end;v++){
        const name=parts[v][0];
        j[name.slice(name.indexOf('/')+1)]=joints[name];
      }
      m.pose=i<racers.length?pacer(T,m.group,j,i):clap(T,m.group,j,i-racers.length);
      yield;
    }
    ok=true;
    return {crew,draw,mesh,root,release};
  }finally{if(!ok)release();}
}
