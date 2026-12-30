import {build} from './north-kumgol-build.js';
import {vendors} from './north-kumgol-people.js';
import {plotHeight,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {paint} from './north-kumgol-paint.js';
import {lamps} from './north-kumgol-glass.js';

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,z,y,angle}=site,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  let actors,mesh,map,job,live=false,gone=false,cut;
  const bounds=[],steps=[],surface=footprint(site,170,-167,52,42);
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
    const {g,first,square}=yield* build(T,read,steps,block);
    cut=g.index.array.indexOf(first);
    mesh=(yield* parkMesh(T,g)).mesh;
    map=yield* paint(T);
    mesh.material.map=map;
    mesh.material.emissiveMap=lamps(T);
    mesh.material.emissive.setHex(0xffebcd);
    mesh.material.emissiveIntensity=0;
    mesh.material.shadowSide=T.DoubleSide;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.name='KP Kumgol terraces';
    mesh.position.set(x,y,z);mesh.rotation.y=-t;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    yield;
    actors=yield* vendors(T,scene,site,read,square,collider);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(162,-374).then(tile=>{
    if(gone||!tile)return;
    const floor=plotHeight(162,-374,tile);
    job=create((u,v)=>floor(x+u*c-v*s,z+v*c+u*s)-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,hour){
    if(!live)return;
    const h=hour??globalThis.__game?.clockH?.()??12;
    mesh.material.emissiveIntensity=h>=18||h<6?.84:0;
    const season=typeof read==='function'?read(Date.now(),site.lat,y)?.k:read?.k;
    const snow=season==='bare'||globalThis.__game?.weather?.mode==='snow';
    const g=mesh.geometry,n=snow?g.index.count:cut;
    if(g.drawRange.count!==n)g.setDrawRange(0,n);
  }
  function frame(ms,pos,hour){
    if(live&&pos)actors.frame(ms,pos,hour);
  }
  return {ready,surface,watch,frame,dispose(){
    if(gone)return;
    gone=true;job?.return();actors?.dispose();actors=null;
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.emissiveMap?.dispose();mesh.material.dispose();
    }
    map?.dispose();job=mesh=map=null;steps.length=bounds.length=0;
  }};
}
