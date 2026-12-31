import {workshop,plotHeight,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {colours} from './north-kowon-leaves.js';
import {centre} from './north-taechon-row.js';
import {entries,landing} from './north-taechon-doors.js';
import {avenue} from './north-taechon-beds.js';
import {stems,blooms,crowns} from './north-taechon-trees.js';
import {paint,glow} from './north-taechon-paint.js';

export function createScenery({T,scene,terrain,collider}){
  const {x,y,z,angle}=centre,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const bounds=[],steps=[];
  let job,mesh,map,light,tint,live=false,dead=false,bare,buds;
  const surface=footprint(centre,94,-27,18,16);
  surface.floor=(a,b)=>{
    if(!live)return;
    const h=landing(steps,c*(a-x)+s*(b-z),c*(b-z)-s*(a-x));
    if(h!=null)return y+h;
  };
  const hit=(u,h,v,w,d,t,turn=0)=>{
    const p={x:x+u*c-v*s,y:y+h,z:z+v*c+u*s,angle:angle+turn};
    bounds.push(footprint(p,w/2,-d/2,d/2,t));
  };
  function* build(tile){
    const sample=plotHeight(-131,-261,tile);
    const ground=(u,v)=>sample(x+c*u-s*v,z+s*u+c*v)-y;
    const k=workshop(T,128,[503,6,0,0]),trees=[],pots=[],tips=[];
    let state=223509159;
    const rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
    yield* entries(k,ground,steps);
    yield* avenue(k,ground,hit,trees,pots);
    yield* stems(k,trees,pots,rand,tips);
    const flowers=k.count;
    blooms(k,pots);
    const leaves=k.count;
    yield* crowns(k,tips,rand);
    const g=k.finish();
    bare=g.index.array.indexOf(flowers);
    buds=g.index.array.indexOf(leaves);
    const packed=yield* parkMesh(T,g,leaves);
    mesh=packed.mesh;
    tint=colours(mesh,packed.first);
    map=yield* paint(T);
    const m=mesh.material;
    m.map=map;m.alphaTest=.43;m.shadowSide=T.BackSide;
    light=glow(m);
    mesh.position.set(x,y,z);
    mesh.name='KP Taechon avenue';
    mesh.rotation.y=-r;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    mesh.castShadow=mesh.receiveShadow=true;
    yield;
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(-131,-261).then(tile=>{
    if(dead||!tile)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,hour){
    if(!live)return;
    const season=(typeof read==='function'?read(Date.now(),39.9172,y):read)?.k;
    const h=hour??globalThis.__game?.clockH?.()??12;
    light(h);
    const g=mesh.geometry;
    // The pink planters appear before the street trees leaf out.
    const cut=season==='bare'?bare:season==='spring'?buds:g.index.count;
    if(cut===g.index.count)tint(season);
    if(g.drawRange.count!==cut)g.setDrawRange(0,cut);
  }
  return {ready,watch,surface,dispose(){
    if(dead)return;
    dead=true;job?.return();
    if(live){
      live=false;scene.remove(mesh);collider?.removeExtra(bounds);
    }
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    map?.dispose();
    bounds.length=steps.length=0;
  }};
}
