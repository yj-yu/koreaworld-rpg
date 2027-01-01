// Surface dressing for the existing Kuju Fortress model. Leave its
// steps, arch, crossing, stair railings and surrounding roads intact.
import {workshop,footprint} from './north-display-kit.js';
import {grain,blank} from './north-kuju-grit.js';
import {ashlar} from './north-kuju-face.js';
import {approach} from './north-kuju-stones.js';
import {verge} from './north-kuju-hedge.js';
import {grove} from './north-kuju-grove.js';

export function createScenery({T,scene,sites:[site],collider}){
  const {x,y,z,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const bounds=[];
  let mesh,map,gone=false,winter,cut,day,read;
  function block(u,v,w,d,top){
    bounds.push(footprint({x:x+c*u-s*v,z:z+s*u+c*v,angle,y},w,-d,d,top));
  }
  function* build(){
    const k=workshop(T,128,blank);
    yield* ashlar(k);
    yield* approach(k,block);
    yield* verge(k);
    const leaves=yield* grove(k,block),leaf=k.count;
    yield* leaves();
    map=yield* grain(T);
    const g=k.finish();
    g.setDrawRange(0,g.index.count);
    cut=g.index.array.indexOf(leaf);
    const mat=new T.MeshLambertMaterial({vertexColors:true,map,alphaHash:true,side:T.DoubleSide});
    mesh=new T.Mesh(g,mat);
    mesh.position.set(x,y,z);
    mesh.rotation.y=-r;
    mesh.name='KP Kuju stonework';
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    mesh.castShadow=mesh.receiveShadow=true;
    scene.add(mesh);
    collider?.addExtra(bounds);
  }
  const job=build();
  const ready=(async()=>{
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* local view and tests */ }
  })();
  function watch(season){
    if(gone||!mesh||!season)return;
    const now=Date.now(),stamp=Math.floor((now+32400000)/86400000);
    if(day===stamp&&read===season)return;
    day=stamp;read=season;
    const bare=season(now,site.lat,y).k==='bare';
    if(bare!==winter){
      winter=bare;
      mesh.geometry.setDrawRange(0,bare?cut:mesh.geometry.index.count);
    }
  }
  return {ready,watch,dispose(){
    if(gone)return;
    gone=true;job.return();
    if(mesh){
      collider?.removeExtra(bounds);
      scene.remove(mesh);
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
      mesh=null;
    }
    map?.dispose();map=null;
  }};
}
