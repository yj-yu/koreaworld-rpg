import {aprons} from './north-hamhung-apron.js';
import {pipes} from './north-hamhung-pipes.js';
import {pair} from './north-hamhung-pair.js';
import {stems,crowns} from './north-hamhung-trees.js';
import {verge} from './north-hamhung-verge.js';
import {parked} from './north-hamhung-bicycles.js';
import {plot} from './north-hamhung-ground.js';
import {workshop} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {finish,sheet,white} from './north-hamhung-sheet.js';
import {lay,paving,sidewalk} from './north-hamhung-pavement.js';
import {frontage} from './north-hamhung-flats.js';
import {kitchen} from './north-hamhung-kitchen.js';

export function createScenery({T,scene,terrain,sites:[site],collider}){
  const hits=[],path=sidewalk(site);
  let people,mesh,job,leaves,season,dead=false;
  function* build(tile){
    const k=workshop(T,sheet,white),land=plot(site,tile,hits),p=lay(land.ground);
    yield* paving(k,p);
    yield* frontage(k,land.block);
    yield* kitchen(k,land.block);
    yield* pipes(k,land.block);
    yield* parked(k,{...p,block:land.block});
    p.strips=yield* verge(k,land);
    yield* aprons(k,p.strips,land.ground);
    const groups=yield* stems(k,land),split=k.count;
    yield* crowns(k,groups);
    const g=k.finish(),cut=g.index.array.indexOf(split);
    let packed,ink;
    try{
      packed=yield* parkMesh(T,g);
      ink=yield* finish(T);
      people=yield* pair(T,scene,site,p);
    }finally{
      if(!people){ink?.dispose();g.dispose();packed?.mesh.material.dispose();}
    }
    mesh=packed.mesh;
    mesh.name='KP Hamhung kitchen';
    mesh.material.map=ink;mesh.material.alphaTest=.357;
    const rgb=g.attributes.color,at=3*g.index.array[cut];
    const original=rgb.array.slice(at);
    leaves=()=>{
      g.setDrawRange(0,season==='bare'?cut:g.index.count);
      if(season==='bare')return;
      const tint=season==='autumn'?[3.69,.862,.414]:season==='spring'?[1.61,1.224,1.01]:[1,1,1];
      for(let i=0;i<original.length;i++){
        rgb.array[at+i]=Math.min(255,tint[i%3]*original[i]);
      }
      rgb.needsUpdate=true;
    };
    leaves();
    mesh.position.set(site.x,site.y,site.z);
    mesh.rotation.y=-site.angle*Math.PI/180;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);collider?.addExtra(hits);
    path.set(p);
  }
  const ready=terrain(49,-260).then(tile=>{
    if(dead||!tile)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  let reader,day;
  function watch(read){
    if(!read)return;
    const t=Date.now(),d=Math.floor((t+32400000)/86400000);
    if(reader===read&&day===d)return;
    reader=read;day=d;
    const next=read(t,site.lat,site.y).k;
    if(season!==next){season=next;leaves?.();}
  }
  function frame(ms,pos,hour){
    people?.frame(ms,pos,hour,season);
  }
  return {ready,frame,watch,surface:path.surface,dispose(){
    if(dead)return;
    path.set(null);
    dead=true;job?.return();people?.dispose();people=null;
    if(!mesh)return;
    collider?.removeExtra(hits);
    scene.remove(mesh);globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=null;leaves=null;
  }};
}
