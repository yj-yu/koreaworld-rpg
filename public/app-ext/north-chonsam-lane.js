import {shelter} from './north-chonsam-shelter.js';
import {earth} from './north-chonsam-yard.js';
import {pair,animate} from './north-chonsam-pair.js';
import {spurs} from './north-chonsam-twigs.js';
import {season} from './north-chonsam-season.js';
import {wood,canopy} from './north-chonsam-orchard.js';
import {plots,porch,sill} from './north-chonsam-slope.js';
import {court} from './north-chonsam-fence.js';
import {workshop} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {rows} from './north-chonsam-rows.js';
import {blank,height,pigment} from './north-chonsam-ink.js';
import {pitches} from './north-chonsam-tiles.js';
import {walls} from './north-chonsam-join.js';

export function createScenery({T,scene,terrain,collider,sites:[site]}){
  const {x,y,z,angle}=site;
  const hits=[],stairs=[],people=[];
  let change,move,mesh,ink,live=false,dead=false;
  function* build(tiles){
    const k=workshop(T,height,blank),land=plots(site,tiles,hits);
    for(const [i,[,,,u,v,h,s]] of rows.entries()){
      k.place(u,h-y,v,0);
      yield* pitches(k,s,i);
      yield* walls(k,s,i);
      k.place(0,0,0,0);
      porch(k,rows[i],y,land.ground,stairs);
      yield* court(k,land,rows[i],i);
      yield* earth(k,land,rows[i],i);
      yield;
    }
    k.place(0,0,0,0);
    yield* shelter(k,land);
    const {buds,crop}=yield* wood(k,land);
    const start=k.count;
    yield* canopy(k,buds);
    spurs(k,crop);
    const middle=k.count;
    yield;
    const couple=yield* pair(k,site,tiles,people,crop);
    const g=k.finish();
    const local=g.attributes.position.array.slice(3*couple.start,3*couple.end);
    const a=g.index.array.findIndex(v=>v>=start),b=g.index.array.findIndex(v=>v>=middle);
    const limit=g.index.array.findIndex(v=>v>=couple.limit);
    const packed=yield* parkMesh(T,g,couple.start);
    mesh=packed.mesh;
    move=animate(T,mesh,site,packed.first,local,couple.group);
    change=season(mesh,a,b,limit,site,collider,people,move);
    ink=yield* pigment(T);
    mesh.name='KP Chonsam lane';
    mesh.material.shadowSide=T.BackSide;
    mesh.material.map=ink;mesh.material.alphaTest=.31;
    mesh.position.set(x,y,z);mesh.rotation.y=-angle*Math.PI/180;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);collider?.addExtra(hits);live=true;
  }
  let job;
  const ready=Promise.all([terrain(44,-167),terrain(45,-167)]).then(tiles=>{
    if(dead||tiles.some(t=>!t))return;
    job=build(tiles);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,light,pos){if(live)change.watch(read,light,pos);}
  function frame(ms,pos,light){
    if(live&&change.show(light,pos))move.frame(ms,pos);
  }
  return {ready,surface:sill(site,stairs,()=>live),watch,frame,dispose(){
    if(dead)return;
    dead=true;job?.return();
    if(live)collider?.removeExtra(hits);
    change?.clear();
    if(mesh){
      scene.remove(mesh);globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();ink?.dispose();
    }
    change=move=mesh=ink=null;stairs.length=0;live=false;
  }};
}
