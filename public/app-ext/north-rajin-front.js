import {workshop,plotHeight,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {neighbours} from './north-rajin-barber.js';
import {rooms,produce} from './north-rajin-goods.js';
import {haircuts} from './north-rajin-salon.js';
import {paint,lamps,paper} from './north-rajin-paint.js';
import {sashes} from './north-rajin-sashes.js';
import {trim} from './north-rajin-trim.js';
import {paving,lighting} from './north-rajin-paving.js';
import {branches,leaves} from './north-rajin-trees.js';

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,y,z,angle}=site,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const bounds=[];
  function block(u,v,w,d,h,turn=0){
    bounds.push(footprint({x:x+u*c-v*s,y,z:z+u*s+v*c,angle:angle+turn},
      w/2,-d/2,d/2,h));
  }
  let actors,mesh,map,job,gone=false,attached=false,inside,bare,green,start,period;
  function* make(land){
    const k=workshop(T,288,paper);
    // The interior precedes the view down the street. Drop the first
    // range on departure, and the separate leaf range in winter.
    yield* rooms(k);
    yield* produce(k,block);
    yield* haircuts(k,block);
    const walls=k.count;
    yield* sashes(k,site);
    yield* trim(k,block);
    yield* paving(k,site,land);
    yield* lighting(k,block);
    const trees=yield* branches(k,block);
    const first=k.count;
    yield* leaves(k,trees);
    const g=k.finish();
    inside=g.index.array.indexOf(walls);
    bare=g.index.array.indexOf(first);
    yield;
    const packed=yield* parkMesh(T,g,first);
    mesh=packed.mesh;
    start=packed.first*3;green=g.attributes.color.array.slice(start);
    map=yield* paint(T);
    mesh.name='KP Rajin jade row';
    mesh.material.map=map;
    mesh.material.alphaTest=.352;
    mesh.material.emissiveMap=lamps(T);
    mesh.material.emissive.setHex(0xfff1e4);
    mesh.material.emissiveIntensity=0;
    mesh.material.shadowSide=T.BackSide;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-a;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);collider?.addExtra(bounds);attached=true;
    yield;
    actors=yield* neighbours(T,scene,site,collider);
  }
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000);
  const ready=terrain(tx,tz).then(tile=>{
    if(gone)return;
    const land=plotHeight(tx,tz,tile);
    job=make((u,v)=>land(x+u*c-v*s,z+u*s+v*c)-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  let close=true,readAt,year;
  function watch(read,hour,pos,ms){
    if(!map)return;
    const h=hour??globalThis.__game?.clockH?.()??12;
    actors?.watch(pos,h,ms);
    const g=mesh.geometry;
    mesh.material.emissiveIntensity=h>=18||h<5.68?.91:0;
    const now=Date.now(),day=Math.floor((now+32400000)/86400000);
    if(read!==readAt||day!==year){
      readAt=read;year=day;
      const k=typeof read==='function'?read(now,site.lat,y).k:read?.k;
      if(k!==period){
        const col=g.attributes.color;
        period=k;col.array.set(green,start);
        if(k==='spring'||k==='autumn'){
          const autumn=k==='autumn';
          for(let j=start;j<col.array.length;j+=3){
            const v=col.array[j+1];
            col.array[j]=v*(autumn?2.03:1.04);
            col.array[j+1]=v*(autumn?.856:1.295);
            col.array[j+2]=v*(autumn?.163:.411);
          }
        }
        col.needsUpdate=true;
      }
    }
    const range=close?119:97;
    close=!pos||(pos.x-x)**2+(pos.z-z)**2<range*range;
    const from=close?0:inside;
    g.setDrawRange(from,(period==='bare'?bare:g.index.count)-from);
  }
  return {ready,watch,frame(now,pos,hour){actors?.frame(now,pos,hour);},dispose(){
    if(gone)return;
    gone=true;job?.return();actors?.dispose();actors=null;
    if(mesh){
      if(attached){collider?.removeExtra(bounds);scene.remove(mesh);}
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.emissiveMap?.dispose();
      mesh.material.dispose();
    }
    map?.dispose();mesh=green=map=null;
  }};
}
