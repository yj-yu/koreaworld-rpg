import {neighbours} from './north-pukan-neighbours.js';
import {ledges,blossom} from './north-pukan-yard.js';
import {branches,crowns} from './north-pukan-grove.js';
import {cables,lamps,flues} from './north-pukan-lines.js';
import {plotHeight,workshop,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {paint,blank} from './north-pukan-paint.js';
import {place,finish} from './north-pukan-finish.js';
import {road,pave} from './north-pukan-path.js';
import {entry} from './north-pukan-gate.js';
import {street,court} from './north-pukan-plots.js';
import {walls} from './north-pukan-walls.js';
import {tiles} from './north-pukan-tiles.js';

const rad=Math.PI/180;
export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,y,z,angle}=site,c=Math.cos(angle*rad),s=Math.sin(angle*rad);
  let actors,mesh,map,job,live=false,gone=false;
  let track,first,green,cut;
  const bounds=[],surface=footprint(site,46,-12,12,2);
  surface.floor=(X,Z)=>{
    if(live){
      const h=track.walk(c*(X-x)+s*(Z-z),c*(Z-z)-s*(X-x));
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
    for(const q of street){
      for(const room of q.rooms){
        place(k,q,y);
        tiles(k,room,q.id,true);
        finish(k,q,y,room);
        yield;
      }
    }
    track=road(ground,court.y-y);
    k.place(0,0,0,0);
    yield* pave(k,ground,track);
    yield* walls(k,blocks(site),ground);
    yield* entry(k,blocks(court),y);
    yield* ledges(k,y);
    flues(k,y);
    yield* cables(k,blocks(site),ground);
    const buds=yield* branches(k,blocks(site),ground,y,blocks(court));
    const keep=k.count;
    yield* crowns(k,buds,y);
    blossom(k,y);
    const g=k.finish();
    cut=g.index.array.indexOf(keep);
    const packed=yield* parkMesh(T,g,keep);
    mesh=packed.mesh;
    first=packed.first*3;
    green=mesh.geometry.attributes.color.array.slice(first);
    mesh.material.emissiveMap=lamps(T);
    mesh.material.emissive.setHex(0xfff1de);
    mesh.material.emissiveIntensity=0;
    map=yield* paint(T);
    mesh.name='KP Pukan lane';
    mesh.material.map=map;mesh.material.alphaTest=.32;
    mesh.material.shadowSide=T.DoubleSide;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-angle*rad;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    yield;
    actors=yield* neighbours(T,scene,site,track,collider);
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
    mesh.material.emissiveIntensity=h>=18||h<5.69?.831:0;
    const now=Date.now(),day=Math.floor((now+32400000)/86400000);
    if(source===read&&stamp===day)return;
    source=read;stamp=day;
    const k=typeof read==='function'?read(now,site.lat,y).k:read?.k;
    if(k===season)return;
    const g=mesh.geometry;
    season=k;g.setDrawRange(0,k==='bare'?cut:g.index.count);
    if(k==='bare')return;
    const {color}=g.attributes;
    color.array.set(green,first);
    if(k==='spring'||k==='autumn'){
      for(let i=first;i<color.array.length;i+=3){
        const v=color.array[i+1];
        color.array[i]=v*(k==='spring'?1.02:2.25);
        color.array[i+1]=v*(k==='spring'?1.45:.837);
        color.array[i+2]=v*(k==='spring'?.53:.21);
      }
    }
    color.needsUpdate=true;
  }
  function frame(ms,pos,hour){
    if(live&&pos)actors.frame(ms,pos,hour,season!=='bare');
  }
  return {ready,surface,watch,frame,dispose(){
    if(gone)return;
    gone=true;job?.return();actors?.dispose();actors=null;
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.emissiveMap?.dispose();
      mesh.material.dispose();
    }
    map?.dispose();job=mesh=map=track=green=null;
  }};
}
