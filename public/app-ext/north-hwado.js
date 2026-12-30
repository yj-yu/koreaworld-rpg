import {workshop,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {print,blank} from './north-hwado-paint.js';
import {bed,beds} from './north-hwado-beds.js';
import {margins} from './north-hwado-shore.js';
import {stores} from './north-hwado-stores.js';
import {reflections,mirror} from './north-hwado-mirror.js';
import {raker} from './north-hwado-raker.js';
import {bicycle} from './north-hwado-cycle.js';
import {flumes} from './north-hwado-flumes.js';

export function createScenery({T,scene,sites:[site],collider}){
  const {x,z,y,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const bounds=[];
  let mesh,map,worker,shine,gone=false;
  const surface={x0:x-209,x1:x+211,z0:z-179,z1:z+179,floor(X,Z){
    if(!mesh)return;
    const u=X-x,v=Z-z;
    const h=bed(c*u+s*v,c*v-s*u);
    if(h!=null)return y+h;
  }};
  function* build(){
    const k=workshop(T,320,blank);
    function block(u,v,w,d,h,turn=0){
      bounds.push(footprint({x:x+u*c-v*s,z:z+u*s+v*c,y,angle:angle+turn},w*.5,-d*.5,d*.5,h));
    }
    yield* beds(k);
    yield* margins(k);
    yield* stores(k,block);
    yield* flumes(k,block);
    bicycle(k,block);
    yield;
    const mark=k.count,marks=reflections(k);
    const g=k.finish(),begin=g.index.array.indexOf(mark);
    yield;
    const packed=yield* parkMesh(T,g,mark);
    map=yield* print(T);
    mesh=packed.mesh;
    mesh.name='KP Hwado salt pans';
    mesh.material.map=map;
    // Keep broad horizontal pans out of their own shadow depth pass.
    mesh.material.shadowSide=T.BackSide;
    mesh.position.set(x,y,z);mesh.rotation.y=-r;
    mesh.receiveShadow=mesh.castShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    shine=mirror(T,packed,begin,marks);
    scene.add(mesh);collider?.addExtra(bounds);
    yield;
    worker=yield* raker(T,scene,site,collider,marks);
  }
  const job=build();
  let ready;
  if(globalThis.__koopWork)ready=globalThis.__koopWork.run(job);
  else while(!job.next().done){ /* offline */ }
  let last,period,stamp;
  function watch(read,light,pos,ms){
    if(!mesh)return;
    const clock=Date.now(),day=Math.floor((clock+32400000)/86400000);
    if(read!==last||day!==stamp){
      last=read;stamp=day;
      period=typeof read==='function'?read(clock,38.815,y).k:read?.k??'summer';
    }
    const prior=worker?.frame;
    worker?.watch(period,light??globalThis.__game?.clockH?.()??12,pos,ms);
    shine(period==='bare',!!worker?.visible,worker?.frame!==prior);
  }
  return {ready,watch,surface,dispose(){
    if(gone)return;
    gone=true;
    job.return();worker?.dispose();worker=shine=null;
    if(mesh){
      mesh.onBeforeRender=T.Object3D.prototype.onBeforeRender;
      collider?.removeExtra(bounds);scene.remove(mesh);
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    map?.dispose();map=mesh=null;
  }};
}
