import {rotunda} from './north-ragwon-hall.js';
import {shelter} from './north-ragwon-piers.js';
import {vessel} from './north-ragwon-vessel.js';
import {fittings,gear} from './north-ragwon-fittings.js';
import {orchard,foliage} from './north-ragwon-planting.js';
import {lanes} from './north-ragwon-lanes.js';
import {room,approach} from './north-ragwon-room.js';
import {quay} from './north-ragwon-quay.js';
import {course} from './north-ragwon-course.js';
import {workshop,footprint,plotHeight} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {paint,lightMap,blank} from './north-ragwon-paint.js';
import {plots,home} from './north-ragwon-homes.js';

const rad=Math.PI/180;
export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,z}=site;
  const bounds=[],surface=footprint(site,237,-82,375,18);
  let mesh,map,boat,job,live=false,gone=false;
  let sheet,summer,first,cut,season;
  surface.floor=(u,v)=>live?sheet.walk(u-x,v-z):undefined;
  function blocks(lot){
    const r=lot.angle*rad,c=Math.cos(r),s=Math.sin(r);
    return (u,h,v,w,d,height,turn=0)=>{
      const p={x:lot.x+c*u-s*v,y:lot.y+h,z:lot.z+s*u+c*v,angle:lot.angle+turn};
      bounds.push(footprint(p,w*.5,-d*.5,d*.5,height));
    };
  }
  function* build(ground){
    const k=workshop(T,192,blank);
    sheet=course();
    const houses=plots(ground);
    yield* rotunda(k,ground,sheet,q=>blocks({...q,x:x+q.x,z:z+q.z}));
    for(const q of houses){
      const block=blocks({...q,x:x+q.x,z:z+q.z});
      home(k,q,block);
      if(q.open)room(k,block,q,sheet);
      approach(k,q,sheet,ground);
      yield;
    }
    k.place(0,0,0,0);
    yield* quay(k,ground,sheet);
    yield* lanes(k,ground,sheet);
    yield* shelter(k,sheet);
    yield* fittings(k,ground,blocks(site));
    gear(k,blocks(site),ground);yield;
    const tips=yield* orchard(k,ground,blocks(site));
    const start=k.count;
    yield* foliage(k,tips);
    const g=k.finish();
    cut=g.index.array.indexOf(start);
    const packed=yield* parkMesh(T,g,start);
    first=packed.first*3;
    summer=g.attributes.color.array.slice(first);
    mesh=packed.mesh;
    mesh.material.emissiveMap=lightMap(T);
    mesh.material.emissive.setHex(0xffefd8);
    mesh.material.emissiveIntensity=0;
    map=yield* paint(T);
    mesh.name='KP Ragwon seafront';
    mesh.material.map=map;mesh.material.alphaTest=.36;
    mesh.material.shadowSide=T.DoubleSide;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,0,z);
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    yield;
    boat=yield* vessel(T,scene,site,blocks(site),sheet,collider,ground);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(74,-259).then(tile=>{
    if(gone)return;
    const read=plotHeight(74,-259,tile);
    job=build((u,v)=>read(x+u,z+v));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  let source,stamp;
  function watch(read,hour){
    if(!live)return;
    const h=hour??globalThis.__game?.clockH?.()??12;
    mesh.material.emissiveIntensity=h>=18||h<5.69?.84:0;
    const now=Date.now(),day=Math.floor((now+32400000)/86400000);
    if(source===read&&day===stamp)return;
    source=read;stamp=day;
    const k=typeof read==='function'?read(now,site.lat,2).k:read?.k;
    if(k===season)return;
    const g=mesh.geometry;
    season=k;g.setDrawRange(0,k==='bare'?cut:g.index.count);
    if(k==='bare')return;
    const {color}=g.attributes;
    color.array.set(summer,first);
    if(k==='spring'||k==='autumn'){
      for(let i=first;i<color.array.length;i+=3){
        const v=color.array[i+1];
        color.array[i]=Math.min(255,v*(k==='spring'?1.02:2.17));
        color.array[i+1]=Math.min(255,v*(k==='spring'?1.36:.84));
        color.array[i+2]=v*(k==='spring'?.512:.25);
      }
    }
    color.needsUpdate=true;
  }
  function frame(ms,pos,hour){
    if(live&&pos)boat.frame(ms,pos,hour);
  }
  return {ready,surface,watch,frame,dispose(){
    if(gone)return;
    gone=true;job?.return();boat?.dispose();boat=null;
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.emissiveMap?.dispose();
      mesh.material.dispose();
    }
    map?.dispose();summer=sheet=job=mesh=map=null;
  }};
}
