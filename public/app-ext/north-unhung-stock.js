import {workshop,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {wing} from './north-unhung-wing.js';
import {rows,treeX,treeZ,inBed,soil} from './north-unhung-rows.js';
import {foliage} from './north-unhung-branches.js';
import {level} from './north-unhung-pots.js';
import {white,paper} from './north-unhung-rubber.js';
import {attendant} from './north-unhung-attendant.js';

export function createScenery({T,scene,collider,sites:[{base}]}){
  const {x,y,z,angle}=base;
  const t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  const at=(u,h,v,r=0)=>({x:x+u*c-v*s,z:z+v*c+u*s,y:y+h,angle:angle+r});
  const bounds=[],surface=footprint(at(266,-5,36),8.3,-22,22,2);
  const u=treeX+.947,v=treeZ+.061;
  const stood=at(u,level(u),v,90),day=[footprint(stood,.427,-.429,.521,1.729)];
  let live=false,gone=false,enabled=false,shown=false;
  let mesh,map,job,worker,cut;
  function block(a,h,b,w,d,top,r=0){
    bounds.push(footprint(at(a,h,b,r),w*.5,-d*.5,d*.5,top));
  }
  surface.floor=(a,b)=>{
    if(!live)return;
    const u=(a-x)*c+(b-z)*s,v=(b-z)*c-(a-x)*s;
    if(inBed(u,v))return y+level(u);
  };
  function* create(){
    const k=workshop(T,256,white);
    // Centre the packed positions on this part of the grounds.
    // The narrow tubes need finer steps than the entire valley.
    const place=k.place,ox=258,oz=39,oy=level(ox);
    k.place=(a,h,b,r)=>place(a-ox,h-oy,b-oz,r);
    yield* wing(k,block);
    const trees=yield* rows(k,block);
    const start=k.count;
    yield* foliage(k,trees);
    const g=k.finish();
    cut=g.index.array.indexOf(start);
    mesh=(yield* parkMesh(T,g)).mesh;
    map=yield* paper(T);
    mesh.material.map=map;mesh.material.alphaTest=.388;
    mesh.material.shadowSide=T.BackSide;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.name='KP Unhung stock';
    const q=at(ox,oy,oz);
    mesh.position.set(q.x,q.y,q.z);mesh.rotation.y=-t;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    yield;
    worker=yield* attendant(T,scene,stood,level(treeX)+soil-.042-level(u));
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=Promise.resolve().then(()=>{
    if(gone)return;
    job=create();
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function rest(){
    if(!shown)return;
    worker.close();collider?.removeExtra(day);shown=false;
  }
  function watch(read,hour=globalThis.__game?.clockH?.()??12){
    if(!live)return;
    const k=typeof read==='function'?read(Date.now(),base.lat,y)?.k:read?.k;
    const mode=globalThis.__game?.weather?.mode;
    const bare=k==='bare'||mode==='snow';
    const g=mesh.geometry,n=bare?cut:g.index.count;
    if(g.drawRange.count!==n)g.setDrawRange(0,n);
    enabled=!bare&&hour>=8&&hour<18&&mode!=='rain'&&mode!=='storm';
    if(!enabled)rest();
  }
  function frame(ms,pos){
    if(!live||!enabled||!pos)return;
    const d2=(pos.x-stood.x)**2+(pos.z-stood.z)**2;
    if(d2>9216){rest();return;}
    if(!shown){
      if(d2<1.8496)return;
      collider?.addExtra(day);shown=true;
    }
    worker.frame(ms,d2);
  }
  return {ready,surface,watch,frame,dispose(){
    if(gone)return;
    gone=true;job?.return();rest();worker?.dispose();worker=null;
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    map?.dispose();job=mesh=map=null;bounds.length=0;
  }};
}
