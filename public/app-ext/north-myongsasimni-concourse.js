import {margin,foliage} from './north-myongsasimni-margin.js';
import {sedan} from './north-myongsasimni-sedan.js';
import {platform} from './north-myongsasimni-platform.js';
import {trusses} from './north-myongsasimni-trusses.js';
import {seats} from './north-myongsasimni-seats.js';
import {hall} from './north-myongsasimni-hall.js';
import {sail} from './north-myongsasimni-sail.js';
import {entrance} from './north-myongsasimni-entrance.js';
import {plaza} from './north-myongsasimni-plaza.js';
import {white,finishings,glow} from './north-myongsasimni-finish.js';
import {clock,hands,bind} from './north-myongsasimni-time.js';
import {parkMesh} from './north-park-kit.js';
import {workshop,footprint} from './north-display-kit.js';

export function createScenery({T,scene,collider,sites:[site]}){
  const {x,y,z,angle}=site,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  const at=(u,h,v,r=0)=>({x:x+u*c-v*s,z:z+v*c+u*s,y:y+h,angle:angle+r});
  const bounds=[],steps=[],surface=footprint(site,162,-72,77.3,28);
  let source,day,cut;
  let live=false,gone=false,mesh,map,tick,job;
  function block(u,h,v,w,d,top,r=0){
    bounds.push(footprint(at(u,h,v,r),w*.5,-d*.5,d*.5,top));
  }
  surface.floor=(a,b)=>{
    if(!live)return;
    const u=(a-x)*c+(b-z)*s,v=(b-z)*c-(a-x)*s;
    for(const read of steps){
      const h=read(u,v);
      if(h!=null)return y+h;
    }
  };
  function* create(){
    const k=workshop(T,256,white);
    yield* sail(k);
    yield* entrance(k,block);
    yield* hall(k,block,steps);
    yield* seats(k,block);
    yield* plaza(k,block,steps);
    yield* sedan(k,block);
    yield* platform(k,block,steps);
    yield* trusses(k);
    yield* clock(k);
    const leaf=[];
    yield* margin(k,block,leaf);
    const start=hands(k),winter=k.count;
    yield* foliage(k,leaf);
    const g=k.finish();
    cut=g.index.array.indexOf(winter);
    const slot=g.index.array.indexOf(start);
    mesh=(yield* parkMesh(T,g,start)).mesh;
    tick=bind(mesh,slot);
    map=yield* finishings(T);
    mesh.name='KP Myongsasimni concourse';
    mesh.material.map=map;
    mesh.material.emissiveMap=glow(T);
    mesh.material.emissive.setHex(0xffdfb2);
    mesh.material.emissiveIntensity=0;
    mesh.material.alphaTest=.424;mesh.material.shadowSide=T.BackSide;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-t;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    yield;
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=Promise.resolve().then(()=>{
    if(gone)return;
    job=create();
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,preset){
    if(!live)return;
    const hour=globalThis.__game?.clockH?.()??12,light=preset??hour;
    tick(hour);
    const now=Date.now(),stamp=Math.floor((now+32400000)/86400000);
    if(day!==stamp||source!==read){
      source=read;day=stamp;
      const season=typeof read==='function'?read(now,site.lat,y)?.k:read?.k;
      const g=mesh.geometry;
      g.setDrawRange(0,season==='bare'?cut:g.index.count);
    }
    mesh.material.emissiveIntensity=light>=18||light<6?.948:.416;
  }
  return {ready,surface,watch,dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.emissiveMap?.dispose();mesh.material.dispose();
    }
    map?.dispose();job=mesh=tick=map=null;steps.length=bounds.length=0;
  }};
}
