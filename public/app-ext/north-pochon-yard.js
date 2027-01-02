// Pochon town. Only this stretch of the old street requests the
// roof, timber frames, masonry and planting.
import {workshop,footprint,plotHeight} from './north-display-kit.js';
import {bare,print} from './north-pochon-print.js';
import {houses} from './north-pochon-houses.js';
import {court} from './north-pochon-court.js';
import {steps} from './north-pochon-steps.js';
import {grove} from './north-pochon-grove.js';
import {paving} from './north-pochon-paving.js';

export function createScenery({T,scene,sites:[p],terrain,collider}){
  const {x,y,z,angle}=p,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000),bounds=[],treads=[];
  const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
  function block(u,v,w,d,top){
    const [x,z]=at(u,v);
    const b=footprint({x,z,y,angle},w*.5,-d*.5,d*.5,top);
    b.low=y-3.35;
    bounds.push(b);
  }
  let mesh,map,job,gone=false,cut,winter,readSeason,day;
  const surface={x0:x-23,x1:x+13,z0:z-4,z1:z+23,floor(a,b){
    if(!mesh)return;
    const u=(a-x)*c+(b-z)*s,v=(b-z)*c-(a-x)*s;
    for(const t of treads){
      if(Math.abs(u-t.x)<=t.w&&Math.abs(v-t.z)<=t.d)return y+t.top;
    }
  }};
  function* build(tile){
    const k=workshop(T,128,bare),read=plotHeight(tx,tz,tile);
    const ground=(u,v)=>read(...at(u,v))-y;
    yield* houses(k,block);
    yield* court(k,block,ground);
    yield* paving(k,ground);
    yield* steps(k,treads,block);
    const leaves=yield* grove(k,block,ground),leaf=k.count;
    yield* leaves();
    map=yield* print(T);
    const g=k.finish();
    g.setDrawRange(0,g.index.count);
    cut=g.index.array.indexOf(leaf);
    const mat=new T.MeshLambertMaterial({map,alphaHash:true,vertexColors:true,side:T.DoubleSide});
    mesh=new T.Mesh(g,mat);
    mesh.name='KP Pochon courtyard';
    mesh.position.set(x,y,z);
    mesh.rotation.y=-r;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    mesh.castShadow=mesh.receiveShadow=true;
    scene.add(mesh);
    collider?.addExtra(bounds);
  }
  const ready=terrain(tx,tz).then(async tile=>{
    if(gone||!tile)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* local view and tests */ }
  });
  function watch(season){
    if(!mesh||!season)return;
    const now=Date.now(),stamp=Math.floor((now+32400000)/86400000);
    if(stamp===day&&readSeason===season)return;
    day=stamp;readSeason=season;
    const bare=season(now,p.lat,y).k==='bare';
    if(winter!==bare){
      winter=bare;
      mesh.geometry.setDrawRange(0,bare?cut:mesh.geometry.index.count);
    }
  }
  return {ready,surface,watch,dispose(){
    if(gone)return;
    gone=true;job?.return();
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
