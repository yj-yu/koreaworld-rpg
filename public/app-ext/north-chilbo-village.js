import {build} from './north-chilbo-build.js';
import {plotHeight,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {paint,lamps} from './north-chilbo-paint.js';

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,z,y,angle}=site,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  let mesh,map,job,live=false,gone=false,cut,bloom,racks;
  const bounds=[],steps=[],surface=footprint(site,196,-39,43,26);
  surface.floor=(u,v)=>{
    if(!live)return;
    const i=(u-x)*c+(v-z)*s,j=(v-z)*c-(u-x)*s;
    for(const stair of steps){
      const h=stair(i,j);
      if(h!=null)return y+h;
    }
  };
  function block(u,h,v,w,d,top,r=0){
    const q={x:x+u*c-v*s,z:z+v*c+u*s,y:y+h,angle:angle+r};
    bounds.push(footprint(q,w*.5,-d*.5,d*.5,top));
  }
  function* create(read){
    const {g,first,harvest,dry}=yield* build(T,site.cabins,read,steps,block);
    cut=g.index.array.indexOf(first);
    bloom=g.index.array.indexOf(harvest);
    racks=g.index.array.indexOf(dry);
    mesh=(yield* parkMesh(T,g)).mesh;
    map=yield* paint(T,site.cabins);
    mesh.material.map=map;
    mesh.material.alphaTest=.436;
    mesh.material.emissiveMap=lamps(T);
    mesh.material.emissive.setHex(0xffebcd);
    mesh.material.emissiveIntensity=0;
    mesh.material.shadowSide=T.DoubleSide;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.name='KP Chilbo lodging';
    mesh.position.set(x,y,z);mesh.rotation.y=-t;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    yield;
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(241,-385).then(tile=>{
    if(gone||!tile)return;
    const floor=plotHeight(241,-385,tile);
    job=create((u,v)=>floor(x+u*c-v*s,z+v*c+u*s)-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,hour){
    if(!live)return;
    const h=hour??globalThis.__game?.clockH?.()??12;
    mesh.material.emissiveIntensity=h>=18||h<6?.84:0;
    const season=typeof read==='function'?read(Date.now(),site.lat,y)?.k:read?.k;
    const mode=globalThis.__game?.weather?.mode;
    const wet=mode==='storm'||mode==='rain'||mode==='snow';
    const g=mesh.geometry;
    const n=season==='bare'||mode==='snow'?cut:season==='spring'?bloom:wet?racks:g.index.count;
    if(g.drawRange.count!==n)g.setDrawRange(0,n);
  }
  return {ready,surface,watch,dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.emissiveMap?.dispose();mesh.material.dispose();
    }
    map?.dispose();job=mesh=map=null;steps.length=bounds.length=0;
  }};
}
