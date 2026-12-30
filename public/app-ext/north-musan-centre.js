import {workshop,footprint,plotHeight} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {print,paper} from './north-musan-print.js';
import {rotunda} from './north-musan-round.js';
import {entry} from './north-musan-doors.js';
import {wings} from './north-musan-roofs.js';
import {square,level,kerb} from './north-musan-square.js';
import {gift} from './north-musan-gift.js';
import {shop} from './north-musan-shop.js';
import {displays} from './north-musan-bins.js';
import {cinema} from './north-musan-cinema.js';
import {standards} from './north-musan-stands.js';
import {grove,leaves} from './north-musan-grove.js';

export function createScenery({T,scene,sites:[site],collider,terrain}){
  const {x,y,z,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const bounds=[];
  let mesh,map,pair,gone=false,indoors,bare,edge;
  const surface={x0:x-63,x1:x+63,z0:z-63,z1:z+63,floor(X,Z){
    if(!mesh)return;
    const u=X-x,v=Z-z;
    const h=level(u*c+v*s,v*c-u*s,edge);
    if(h!=null)return y+h;
  }};
  function block(u,v,w,d,h,turn=0){
    bounds.push(footprint({x:x+u*c-v*s,z:z+u*s+v*c,y,angle:angle+turn},w*.5,-d*.5,d*.5,h));
  }
  function* build(){
    const k=workshop(T,320,paper);
    // A contiguous index range covers the street in every season.
    // Omit the shelves and seats at a distance, the leaves in winter.
    yield* cinema(k,block);
    yield* shop(k,block);
    yield* displays(k,block);
    const walls=k.count;
    yield* square(k,block,edge);
    yield* wings(k);
    yield* entry(k,block);
    yield* rotunda(k,block);
    yield;
    yield* standards(k,block);
    const trees=yield* grove(k,block);
    const first=k.count;
    yield* leaves(k,trees);
    const g=k.finish();
    indoors=g.index.array.indexOf(walls);
    bare=g.index.array.indexOf(first);
    yield;
    const packed=yield* parkMesh(T,g,first);
    map=yield* print(T);
    mesh=packed.mesh;
    mesh.name='KP Musan Service Centre';
    mesh.material.map=map;
    mesh.material.shadowSide=T.BackSide;
    mesh.position.set(x,y,z);
    mesh.rotation.y=-r;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);collider?.addExtra(bounds);
    yield;
    pair=yield* gift(T,scene,site,collider);
  }
  let job;
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000);
  const ready=terrain(tx,tz).then(tile=>{
    if(gone)return;
    const height=plotHeight(tx,tz,tile);
    edge=kerb((u,v)=>height(x+u*c-v*s,z+u*s+v*c)-y);
    job=build();
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  let stamp,last,period,near=true;
  function watch(read,light,pos,ms){
    if(!mesh)return;
    const clock=Date.now(),day=Math.floor((clock+32400000)/86400000);
    if(day!==stamp||last!==read){
      stamp=day;last=read;
      period=typeof read==='function'?read(clock,site.lat,y).k:read?.k;
    }
    pair?.watch(pos,light??globalThis.__game?.clockH?.()??12,ms);
    const reach=near?113:91;
    near=!pos||(pos.x-x)**2+(pos.z-z)**2<reach*reach;
    const start=near?0:indoors;
    mesh.geometry.setDrawRange(start,period==='bare'?bare-start:Infinity);
  }
  return {ready,surface,watch,dispose(){
    if(gone)return;
    gone=true;
    job?.return();pair?.dispose();pair=null;
    if(mesh){
      collider?.removeExtra(bounds);scene.remove(mesh);
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    map?.dispose();map=mesh=null;
  }};
}
