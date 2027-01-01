import {copse} from './north-pujon-copse.js';
import {maize} from './north-pujon-maize.js';
import {lamps,poles} from './north-pujon-poles.js';
import {skyline,stores} from './north-pujon-rise.js';
import {edges} from './north-pujon-edges.js';
import {party} from './north-pujon-harvest.js';
import {loading} from './north-pujon-loading.js';
// The two rows share the road slope in one inland relief tile. Wall
// batches remain in view at a distance. Only these closer details
// need the texture sheet and the extra contacts.
import {plotHeight,workshop,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {plots} from './north-pujon-plots.js';
import {facades} from './north-pujon-facades.js';
import {paint,blank} from './north-pujon-paint.js';
import {path,lane} from './north-pujon-track.js';
import {entrance} from './north-pujon-gateway.js';
import {fieldFence,yards} from './north-pujon-fences.js';
import {beds,heads} from './north-pujon-beds.js';

const rad=Math.PI/180;
export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,y,z,angle}=site,c=Math.cos(angle*rad),s=Math.sin(angle*rad);
  let actors,mesh,map,job,live=false,gone=false;
  let track,first,green,cut,small;
  const bounds=[],surface=footprint(site,111,-38,51,11);
  surface.floor=(X,Z)=>{
    if(live){
      const h=track.cross(c*(X-x)+s*(Z-z),c*(Z-z)-s*(X-x));
      if(h!=null)return y+h;
    }
  };
  function blocks(q){
    const a=Math.cos(q.angle*rad),b=Math.sin(q.angle*rad);
    return (u,h,v,w,d,top,turn=0)=>{
      const p={x:q.x+a*u-b*v,y:q.y+h,z:q.z+b*u+a*v,angle:q.angle+turn};
      bounds.push(footprint(p,w*.5,-d*.5,d*.5,top));
    };
  }
  function* build(ground){
    const k=workshop(T,224,blank);
    const block=blocks(site);
    track=lane(ground);
    yield* facades(k,y);
    yield* path(k,ground,track);
    yield* entrance(k,block,ground);
    yield* yards(k,block,ground,plots);
    yield* fieldFence(k,block,ground);
    yield* beds(k,ground);
    yield* loading(k,ground,block);
    yield* poles(k,ground,block);
    yield* edges(k,ground);
    yield* stores(k,ground,block);
    yield* skyline(k,block,ground);
    yield* copse(k,ground,block);
    yield* maize(k,ground,true);
    const keep=k.count;
    yield* copse(k,ground);
    yield* heads(k,ground,false);
    const young=k.count;
    yield* heads(k,ground,true);
    yield* maize(k,ground);
    const g=k.finish();
    cut=g.index.array.indexOf(keep);
    small=g.index.array.indexOf(young);
    const packed=yield* parkMesh(T,g,keep);
    mesh=packed.mesh;
    first=packed.first*3;
    green=mesh.geometry.attributes.color.array.slice(first);
    map=yield* paint(T);
    mesh.material.emissiveMap=lamps(T);
    mesh.material.emissive.setHex(0xffdfaa);
    mesh.material.emissiveIntensity=0;
    mesh.name='KP Pujon gardens';
    mesh.material.map=map;mesh.material.alphaTest=.32;
    mesh.material.shadowSide=T.DoubleSide;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-angle*rad;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    yield;
    actors=yield* party(T,scene,site,ground,collider);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(Math.floor(x/1000),Math.floor(z/1000)).then(tile=>{
    if(gone)return;
    const read=plotHeight(Math.floor(x/1000),Math.floor(z/1000),tile);
    job=build((u,v)=>read(x+c*u-s*v,z+s*u+c*v)-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  let source,stamp,season;
  function watch(read,hour){
    if(!live)return;
    const h=hour??globalThis.__game?.clockH?.()??12;
    mesh.material.emissiveIntensity=h>=18||h<5.75?.814:0;
    const now=Date.now(),day=Math.floor((now+32400000)/86400000);
    if(source===read&&stamp===day)return;
    source=read;stamp=day;
    const k=typeof read==='function'?read(now,site.lat,y).k:read?.k;
    if(k===season)return;
    const g=mesh.geometry;
    season=k;g.setDrawRange(0,k==='bare'?cut:k==='spring'?small:g.index.count);
    if(k==='bare')return;
    const {color}=g.attributes;
    color.array.set(green,first);
    if(k==='spring'||k==='autumn'){
      for(let i=first;i<color.array.length;i+=3){
        const v=color.array[i+1];
        color.array[i]=Math.min(255,v*(k==='spring'?.87:1.16));
        color.array[i+1]=Math.min(255,v*(k==='spring'?1.08:.93));
        color.array[i+2]=v*(k==='spring'?.53:.35);
      }
    }
    color.needsUpdate=true;
  }
  function frame(ms,pos,hour){
    if(live&&pos)actors.frame(ms,pos,hour,season==='summer'||season==='autumn');
  }
  return {ready,surface,watch,frame,dispose(){
    if(gone)return;
    gone=true;job?.return();actors?.dispose();actors=null;
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();
      mesh.material.emissiveMap?.dispose();
      mesh.material.dispose();
    }
    map?.dispose();job=mesh=map=track=green=null;
  }};
}
