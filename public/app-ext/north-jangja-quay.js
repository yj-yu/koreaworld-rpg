import {winter} from './north-jangja-winter.js';
import {benches} from './north-jangja-benches.js';
import {flowerbeds} from './north-jangja-flowers.js';
import {shore} from './north-jangja-shore.js';
import {guests} from './north-jangja-guests.js';
import {service} from './north-jangja-service.js';
import {dining} from './north-jangja-dining.js';
import {workshop,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {paint,lamps,blank} from './north-jangja-paint.js';
import {level} from './north-jangja-stone.js';
import {embankment,climbs} from './north-jangja-wall.js';
import {fences} from './north-jangja-rail.js';
import {terrace} from './north-jangja-terrace.js';
import {saloon} from './north-jangja-saloon.js';
import {cabin} from './north-jangja-cabin.js';
import {ropes} from './north-jangja-lines.js';

const rad=Math.PI/180;
export function createScenery({T,scene,sites:[site],collider}){
  const {x,y,z,angle}=site,c=Math.cos(angle*rad),s=Math.sin(angle*rad);
  const surface=footprint(site,92,27,126,1),bounds=[];
  let sport,bare=false;
  let actors,mesh,map,job,cut,stamp,source,live=false,gone=false;
  surface.floor=(X,Z)=>{
    if(live){
      const u=c*(X-x)+s*(Z-z),v=c*(Z-z)-s*(X-x);
      const h=level(u,v)??sport.floor(u,v);
      if(h!=null)return y+h;
    }
  };
  function block(u,h,v,w,d,top,turn=0){
    const p={x:x+c*u-s*v,z:z+s*u+c*v,y:y+h,angle:angle+turn};
    bounds.push(footprint(p,w*.5,-d*.5,d*.5,top));
  }
  function* create(){
    const k=workshop(T,256,blank);
    yield* embankment(k);
    yield* climbs(k,block);
    yield* shore(k,block);
    yield* terrace(k,block);
    yield* fences(k,block);
    yield* saloon(k,block);
    yield* dining(k,block);
    yield* service(k,block);
    yield* cabin(k);
    yield* ropes(k,block);
    yield* benches(k,block);
    const fixed=k.count;
    yield* flowerbeds(k);
    const g=k.finish();
    cut=g.index.array.indexOf(fixed);
    const packed=yield* parkMesh(T,g,fixed);
    mesh=packed.mesh;
    map=yield* paint(T);
    mesh.material.emissiveMap=lamps(T);
    mesh.material.emissive.setHex(0xffefcf);
    mesh.material.emissiveIntensity=0;
    mesh.name='KP Jangja landing';
    mesh.material.map=map;
    mesh.material.shadowSide=T.DoubleSide;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-angle*rad;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    yield;
    actors=yield* guests(T,scene,site,collider);
    sport=winter(T,scene,site,collider);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=Promise.resolve().then(()=>{
    if(gone)return;
    job=create();
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,hour){
    if(!live)return;
    const h=hour??globalThis.__game?.clockH?.()??12;
    mesh.material.emissiveIntensity=h>=18||h<6?.821:0;
    const now=Date.now(),day=Math.floor((now+32400000)/86400000);
    if(read===source&&stamp===day)return;
    source=read;stamp=day;
    const k=typeof read==='function'?read(now,site.lat,y)?.k:read?.k;
    const g=mesh.geometry;
    bare=k==='bare';
    g.setDrawRange(0,bare?cut:g.index.count);
  }
  function frame(ms,pos,hour){
    if(live&&pos){
      actors.frame(ms,pos,hour);
      return sport.frame(ms,pos,hour,bare);
    }
  }
  return {ready,surface,watch,frame,dispose(){
    if(gone)return;
    gone=true;job?.return();actors?.dispose();actors=null;
    sport?.dispose();sport=null;
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();
      mesh.material.emissiveMap?.dispose();
      mesh.material.dispose();
    }
    map?.dispose();job=mesh=map=null;
  }};
}
