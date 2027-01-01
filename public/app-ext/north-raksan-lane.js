import {plotHeight,footprint,workshop} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {paint,white} from './north-raksan-print.js';
import {rows} from './north-raksan-rows.js';
import {tiles} from './north-raksan-tiles.js';
import {joinery} from './north-raksan-joinery.js';

import {gather} from './north-raksan-harvest.js';
import {aerials} from './north-raksan-aerials.js';
import {shore} from './north-raksan-coast.js';
import {net} from './north-raksan-net.js';
import {crocks} from './north-raksan-crocks.js';
import {steps} from './north-raksan-steps.js';
import {yards} from './north-raksan-yards.js';
import {gates} from './north-raksan-gates.js';
import {walls} from './north-raksan-walls.js';
import {trees} from './north-raksan-crowns.js';
import {colors} from './north-raksan-seasons.js';
import {tracks} from './north-raksan-tracks.js';
import {paving} from './north-raksan-soil.js';

export function createScenery({T,terrain,scene,sites:[site],collider}){
  const {x,z,y,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const bounds=[],paths=[];
  let foliage,coast,job,mesh,map,live=false,dead=false;
  function block(u,h,v,w,d,top,a=0){
    const p={x:x+u*c-v*s,z:z+v*c+u*s,y:y+h,angle:angle+a};
    bounds.push(footprint(p,w*.5,-d*.5,d*.5,top));
  }
  const surface=footprint(site,143,-108,104,6);
  surface.floor=(a,b)=>{
    if(!live)return;
    const u=(a-x)*c+(b-z)*s,v=(b-z)*c-(a-x)*s;
    for(const read of paths){
      const h=read(u,v);
      if(h!=null)return y+h;
    }
  };
  function* build(tile){
    const floor=plotHeight(283,-506,tile);
    const land=(u,v)=>floor(x+u*c-v*s,z+u*s+v*c)-y;
    const k=workshop(T,128,white);
    for(const [i,row] of rows.entries()){
      const [u,h,v,a]=row;
      k.place(u,h-y,v,a);
      tiles(k,row,i);
      joinery(k,row,i);
      if(i%2===1)yield;
    }
    k.place(0,0,0,0);
    const {patch,floor:floorAt}=paving(k,land,paths);
    yield* tracks(land,patch);
    yield* yards(land,patch);
    yield* steps(k,floorAt,patch,land);
    yield* walls(k,floorAt,block);
    yield* gates(k,floorAt,block);
    yield* aerials(k);
    net(k,floorAt,block);
    yield* crocks(k,floorAt,block);
    const marker=yield* trees(k,floorAt,block);
    const end=k.count;
    yield* gather(k);
    const g=k.finish(),bare=g.index.array.indexOf(marker),cut=g.index.array.indexOf(end);
    const model=yield* parkMesh(T,g,marker);
    mesh=model.mesh;
    foliage=colors(mesh,model.first,bare,cut);
    foliage('summer',false);
    map=yield* paint(T);
    mesh.material.map=map;mesh.material.alphaTest=.41;
    mesh.material.shadowSide=T.DoubleSide;
    mesh.name='KP Raksan lane';
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-r;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    coast=yield* shore(T,land,floorAt,block);
    coast.mesh.position.copy(mesh.position);
    coast.mesh.updateMatrix();coast.mesh.matrixAutoUpdate=false;
    scene.add(mesh,coast.mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(283,-506).then(data=>{
    if(dead)return;
    job=build(data);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read){
    if(!live)return;
    const phase=typeof read==='function'?read(Date.now(),site.lat,y)?.k:read?.k;
    const mode=globalThis.__game?.weather?.mode,snow=mode==='snow';
    foliage(phase,snow||phase==='bare',mode!=='rain'&&mode!=='storm');
    coast.change(phase,snow);
  }
  return {ready,watch,surface,dispose(){
    if(dead)return;
    dead=true;job?.return();
    if(live){scene.remove(mesh,coast.mesh);collider?.removeExtra(bounds);live=false;}
    for(const m of [mesh,coast?.mesh])if(m){
      globalThis.__koopRest?.discard?.(m.geometry);
      m.geometry.dispose();m.material.dispose();
    }
    map?.dispose();mesh=job=map=coast=foliage=null;bounds.length=paths.length=0;
  }};
}
