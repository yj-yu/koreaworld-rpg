import {plotHeight,footprint,workshop} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {paint,white} from './north-tongchon-print.js';
import {boardsAtEnds} from './north-tongchon-boards.js';
import {planters} from './north-tongchon-border.js';
import {crest} from './north-tongchon-emblem.js';
import {forecourt} from './north-tongchon-walk.js';
import {visitors} from './north-tongchon-visitors.js';
import {trees} from './north-tongchon-poplar.js';
import {seasons} from './north-tongchon-seasons.js';
import {facing} from './north-tongchon-casement.js';
import {joinery} from './north-tongchon-frame.js';
import {rooftop} from './north-tongchon-roof.js';
import {entry} from './north-tongchon-doors.js';
import {bays,doors} from './north-tongchon-walls.js';

export function createScenery({T,terrain,scene,sites:[site],collider}){
  const {x,z,y,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const bounds=[],paths=[];
  let actors,foliage,awake=false,job,mesh,map,live=false,dead=false;
  function block(u,h,v,w,d,top,a=0){
    const p={x:x+u*c-v*s,z:z+v*c+u*s,y:y+h,angle:angle+a};
    bounds.push(footprint(p,w*.5,-d*.5,d*.5,top));
  }
  const surface=footprint(site,70,-28,19,5);
  surface.floor=(a,b)=>{
    if(!live)return;
    const u=(a-x)*c+(b-z)*s,v=(b-z)*c-(a-x)*s;
    for(const read of paths){
      const h=read(u,v);
      if(h!=null)return y+h;
    }
  };
  function* build(tile){
    const floor=plotHeight(80,-154,tile);
    const land=(u,v)=>floor(x+u*c-v*s,z+u*s+v*c)-y;
    const k=workshop(T,128,white);
    yield* joinery(k);
    yield* facing(k);
    yield* rooftop(k);
    const bay=bays[doors];
    k.place(bay.x,0,bay.z,bay.a);entry(k);
    k.place(0,0,0,0);
    const floorAt=yield* forecourt(k,land,paths);
    yield* crest(k,floorAt,block);
    boardsAtEnds(k,floorAt,block);
    yield* planters(k,floorAt,block);
    const from=yield* trees(k,floorAt,block);
    const g=k.finish(),bare=g.index.array.indexOf(from);
    const model=yield* parkMesh(T,g,from);
    mesh=model.mesh;
    foliage=seasons(mesh,model.first,bare);
    foliage('summer',false);
    map=yield* paint(T);
    mesh.material.map=map;mesh.material.alphaTest=.41;
    mesh.material.shadowSide=T.DoubleSide;
    mesh.name='KP Tongchon lane';
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-r;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    actors=yield* visitors(T,scene,site,floorAt);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(80,-154).then(data=>{
    if(dead)return;
    job=build(data);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read){
    if(!live||!actors)return;
    const phase=typeof read==='function'?read(Date.now(),site.lat,y)?.k:read?.k;
    const weather=globalThis.__game?.weather?.mode;
    const fine=weather!=='rain'&&weather!=='storm'&&weather!=='snow';
    foliage(phase,phase==='bare'||weather==='snow');
    awake=fine&&phase!=='bare';
    if(!awake)actors.hide();
  }
  function frame(ms,pos,hour){
    if(live&&awake)actors.frame(ms,pos,hour);
  }
  return {ready,watch,frame,surface,dispose(){
    if(dead)return;
    dead=true;job?.return();actors?.dispose();actors=null;
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    map?.dispose();mesh=job=map=foliage=null;bounds.length=paths.length=0;
  }};
}
