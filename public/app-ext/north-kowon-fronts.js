import {colours} from './north-kowon-leaves.js';
import {build} from './north-kowon-build.js';
import {plotHeight,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {paint,lamps} from './north-kowon-paint.js';

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,z,y,angle}=site,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  let mesh,map,job,live=false,gone=false,winter,bare,tint;
  const bounds=[],steps=[],surface=footprint(site,128,-34,-5,22);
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
    const {g,first,snow,leaves}=yield* build(T,read,steps,block);
    bare=g.index.array.indexOf(first);
    winter=g.index.array.indexOf(snow);
    g.setDrawRange(bare,g.index.count-bare);
    const packed=yield* parkMesh(T,g,leaves);
    mesh=packed.mesh;tint=colours(mesh,packed.first);
    map=yield* paint(T);
    mesh.material.map=map;
    mesh.material.alphaTest=.436;
    mesh.material.emissiveMap=lamps(T);
    mesh.material.emissive.setHex(0xffebcd);
    mesh.material.emissiveIntensity=0;
    mesh.material.shadowSide=T.BackSide;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.name='KP Kowon shops';
    mesh.position.set(x,y,z);mesh.rotation.y=-t;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    yield;
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(23,-208).then(tile=>{
    if(gone||!tile)return;
    const floor=plotHeight(23,-208,tile);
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
    const cold=season==='bare'||mode==='snow';
    const g=mesh.geometry;
    if(!cold)tint(season);
    const n=cold?winter:g.index.count;
    if(g.drawRange.start!==(cold?0:bare)){
      g.setDrawRange(cold?0:bare,n-(cold?0:bare));
    }
  }
  return {ready,surface,watch,dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.emissiveMap?.dispose();mesh.material.dispose();
    }
    map?.dispose();job=mesh=map=tint=null;steps.length=bounds.length=0;
  }};
}
