import {track} from './north-jongphyong-track.js';
import {shelter} from './north-jongphyong-loft.js';
import {ledge} from './north-jongphyong-bank.js';
import {edge} from './north-jongphyong-sill.js';
import {growth} from './north-jongphyong-wayside.js';
import {repair} from './north-jongphyong-repair.js';
import {apron} from './north-jongphyong-yard.js';
import {colour,sheetH,blank} from './north-jongphyong-paint.js';
import {workshop} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {plot} from './north-jongphyong-ground.js';
import {motorbike} from './north-jongphyong-moped.js';
export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,y,z,angle}=site;
  const hits=[],bank=ledge(site);
  let mesh,dead=false,job,group,cuts,day,reader,stage='summer';
  function crop(){
    if(mesh)mesh.geometry.setDrawRange(0,cuts[stage]??cuts.summer);
  }
  function* build(tile){
    const k=workshop(T,sheetH,blank);
    const land=plot(site,tile,hits);
    yield* apron(k,land);
    yield* edge(k,land);
    yield* bank.build(k,land);
    yield* track(k,land);
    yield* shelter(k,land);
    yield* motorbike(k,land);
    cuts=yield* growth(k,land);
    const g=k.finish();
    for(const key in cuts)cuts[key]=g.index.count-(k.count-cuts[key])*1.5;
    let packed,ink;
    try{
      packed=yield* parkMesh(T,g);
      ink=yield* colour(T);
      group=yield* repair(T,scene,site,land,collider);
    }finally{
      if(!group){g.dispose();packed?.mesh.material.dispose();ink?.dispose();}
    }
    mesh=packed.mesh;mesh.material.map=ink;mesh.material.alphaTest=.411;
    mesh.name='KP Jongphyong lane';
    mesh.position.set(x,y,z);mesh.rotation.y=-angle*Math.PI/180;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    crop();bank.open();scene.add(mesh);collider?.addExtra(hits);
  }
  const ready=terrain(37,-248).then(tile=>{
    if(dead||!tile)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read){
    if(!read)return;
    const now=Date.now(),today=Math.floor((now+32400000)/86400000);
    if(reader===read&&day===today)return;
    day=today;reader=read;
    stage=read(now,site.lat,y).k;crop();
    if(stage==='bare')group?.hide();
  }
  function frame(ms,pos,hour=globalThis.__game?.clockH?.()??12){
    const mode=globalThis.__game?.weather?.mode;
    if(stage!=='bare'&&hour>=9&&hour<17&&mode!=='rain'&&mode!=='snow')group?.frame(ms,pos);
    else group?.hide();
  }
  return {ready,watch,frame,surface:bank.surface,dispose(){
    if(dead)return;
    dead=true;job?.return();bank.clear();group?.dispose();group=null;
    if(!mesh)return;
    collider?.removeExtra(hits);
    scene.remove(mesh);globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=null;
  }};
}
