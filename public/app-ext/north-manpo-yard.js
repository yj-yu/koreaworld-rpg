import { rut } from './north-manpo-verge.js';
import { plume } from './north-manpo-plume.js';
import { footprint, plotHeight, workshop } from './north-display-kit.js';
import { parkMesh } from './north-park-kit.js';
import { front, rear, track } from './north-manpo-parts.js';
import { chassis } from './north-manpo-chassis.js';
import { cab } from './north-manpo-cab.js';
import { nose } from './north-manpo-nose.js';
import { fleet } from './north-manpo-paint.js';
import { bed, tail } from './north-manpo-tray.js';
import { vessel } from './north-manpo-vessel.js';
import { loadBed } from './north-manpo-sacks.js';

// Set the truck on both wheel tracks on the slope down to the river.
// Keep the body rigid, including the twin tyres at each rear hub.
function place(T,mesh,{x,z,angle},h){
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const level=(u,v)=>h(x+c*u-s*v,z+s*u+c*v);
  const avg=u=>(level(u,track)+level(u,-track))/2;
  const slope=u=>(level(u,track)-level(u,-track))/(2*track);
  const dx=(avg(front)-avg(rear))/(front-rear),dz=(slope(front)+slope(rear))/2;
  const y=avg(rear)-rear*dx;
  const up=new T.Vector3(-dx,1,-dz).normalize();
  const forward=new T.Vector3(1,dx,0).normalize();
  const across=new T.Vector3().crossVectors(forward,up);
  mesh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(forward,up,across));
  mesh.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-a));
  mesh.position.set(x,y,z);
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  return footprint({x:x-.169*c,z:z-.169*s,y:y-.16,angle},3.757,-1.27,1.27,3.322);
}

export function createScenery({T,terrain,scene,sites:[site],collider}){
  const boxes=[];
  let job,mesh,action,live=false,dead=false;
  function* build(tile){
    const k=workshop(T);
    yield* rut(k);
    yield* chassis(k);
    yield* cab(k);
    yield* nose(k);
    yield* bed(k);
    yield* fleet(k,tail);
    yield* vessel(k);
    yield* loadBed(k);
    yield;
    const g=k.finish();
    yield;
    mesh=(yield* parkMesh(T,g)).mesh;
    g.deleteAttribute('uv');
    mesh.name='KP Manpo cargo truck';
    mesh.castShadow=mesh.receiveShadow=true;
    boxes.push(place(T,mesh,site,plotHeight(-70,-394,tile)));
    action=plume(T,scene,mesh);
    scene.add(mesh);
    collider?.addExtra(boxes);
    live=true;
  }
  const ready=terrain(-70,-394).then(tile=>{
    if(dead)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,hour,pos){action?.watch(read,hour,pos);}
  function frame(now,pos){action?.frame(now,pos);}
  return {ready,watch,frame,dispose(){
    if(dead)return;
    dead=true;job?.return();action?.dispose();action=null;
    if(live){scene.remove(mesh);collider?.removeExtra(boxes);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    mesh=job=null;boxes.length=0;
  }};
}
