import {borders} from './north-unbong-needles.js';
import {square} from './north-unbong-square.js';
import {hall} from './north-unbong-hall.js';
import {crocks} from './north-unbong-crocks.js';
import {gathering} from './north-unbong-people.js';
import {furrows,field} from './north-unbong-beds.js';
import {fence} from './north-unbong-fence.js';
import {lane} from './north-unbong-paths.js';
import {plot,stairs,entry} from './north-unbong-slope.js';
import {workshop} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {sheetH,blank,colour} from './north-unbong-print.js';
import {homes} from './north-unbong-homes.js';
export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,y,z,angle}=site;
  const hits=[],steps=[];
  let mesh,dead=false,job,group,stage='summer',cuts,day,reader;
  function crop(){
    if(mesh)mesh.geometry.setDrawRange(0,cuts[stage]??cuts.summer);
  }
  function* build(tile){
    const k=workshop(T,sheetH,blank);
    const land=plot(site,tile,hits);
    yield* homes(k);
    yield* stairs(k,land,steps);
    yield* square(k,land);
    yield* hall(k,land,steps);
    yield* lane(k,land);
    yield* fence(k,land);
    yield* borders(k,land);
    yield* crocks(k,land);
    yield* furrows(k,land);
    cuts=yield* field(k,land);
    const g=k.finish();
    for(const key in cuts)cuts[key]=g.index.count-(k.count-cuts[key])*1.5;
    let packed,ink;
    try{
      packed=yield* parkMesh(T,g);
      ink=yield* colour(T);
      group=yield* gathering(T,scene,site,land,collider);
    }finally{
      if(!group){g.dispose();packed?.mesh.material.dispose();ink?.dispose();}
    }
    mesh=packed.mesh;
    mesh.material.map=ink;mesh.material.alphaTest=.384;
    mesh.name='KP Unbong farm';
    mesh.position.set(x,y,z);mesh.rotation.y=-angle*Math.PI/180;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    crop();scene.add(mesh);collider?.addExtra(hits);
  }
  const ready=terrain(-130,-187).then(tile=>{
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
    stage=read(now,site.lat,site.y).k;
    crop();
    if(stage!=='autumn')group?.hide();
  }
  function frame(ms,pos,hour=globalThis.__game?.clockH?.()??12){
    const mode=globalThis.__game?.weather?.mode;
    if(stage==='autumn'&&hour>=8&&hour<16&&mode!=='rain'&&mode!=='snow')group?.frame(ms,pos);
    else group?.hide();
  }
  return {ready,watch,frame,surface:entry(site,steps),dispose(){
    if(dead)return;
    dead=true;job?.return();steps.length=0;
    group?.dispose();group=null;
    if(!mesh)return;
    collider?.removeExtra(hits);
    scene.remove(mesh);globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=null;
  }};
}
