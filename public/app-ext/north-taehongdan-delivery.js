// The cart and digger are already part of the autumn field. Keep the
// working elevator on the same ground frame and use their material.
import { fieldKit } from './north-taehongdan-paint.js';
import { skinned } from './north-pedestrian.js';
import { mount, length, drum, speed, cleats, pitch, belt } from './north-taehongdan-belt.js';
import { lift, alloy, iron } from './north-taehongdan-lift.js';
import { cheeks, roller } from './north-taehongdan-cheeks.js';
import { crop, spill, carry } from './north-taehongdan-crop.js';

function* assemble(T,field,point,load){
  const m=mount(point);
  const p=new T.Vector3(...m(0,0,0));
  const axis=(a,b,c)=>new T.Vector3(...m(a,b,c)).sub(p);
  const frame=new T.Matrix4().makeBasis(axis(1,0,0),axis(0,1,0),axis(0,0,1));
  frame.setPosition(p);
  const k=fieldKit(T),parts=[];
  const group=id=>parts.push([id,[0,0,0],k.count]);
  group('carriage');
  yield* lift(k);
  yield* cheeks(k);
  yield* crop(T,k,frame.clone().invert(),load);
  for(const name of ['drive','idle']){
    group(name);
    roller(k);
  }
  yield;
  for(let i=0;i<cleats;i++){
    group('slat'+i);
    k.box(0,.026,0,.034,.052,1.212,iron);
    k.box(.002,.053,0,.041,.012,1.212,alloy);
    if(i%9===8)yield;
  }
  const potatoes=yield* spill(k,group,m,load);
  yield;
  const {mesh,root,joints}=skinned(T,k,parts,null,'KP Taehongdan elevator',new T.Vector3(2.86,-.34,0),4.75);
  mesh.matrix.copy(frame);mesh.matrixAutoUpdate=false;
  mesh.material.dispose();mesh.material=field.material;
  const slats=Array.from({length:cleats},(_,i)=>joints['slat'+i]);
  joints.drive.position.set(length,-drum,0);
  joints.idle.position.set(0,-drum,0);
  let last=-1;
  function pose(ms,running){
    const time=running?ms:0;
    if(time===last)return;
    last=time;
    const travel=time*.001*speed;
    const spin=-travel/drum;
    joints.drive.rotation.z=spin;
    joints.idle.rotation.z=spin;
    for(let i=0;i<slats.length;i++)belt(slats[i],(travel+i*pitch)%(cleats*pitch));
    carry(joints,potatoes,travel,running);
    root.updateMatrixWorld(true);
  }
  function dispose(){
    field.remove(mesh);
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.skeleton.dispose();mesh.geometry.dispose();
  }
  pose(0,false);
  field.add(mesh);
  return {pose,dispose};
}

export function delivery(T,field,point,load){
  let job,art,last,run=false;
  const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  function* make(){
    art=yield* assemble(T,field,point,load);
    art.pose(last,run);
    job=null;
  }
  function clear(){
    job?.return();job=null;
    art?.dispose();art=null;
  }
  function watch(busy,working,d2,now){
    if(!busy||d2>96**2){if(job||art)clear();return;}
    last=now;
    run=working&&!reduce?.matches&&d2<54**2;
    if(art){art.pose(now,run);return;}
    if(job||d2>76**2)return;
    const next=job=make();
    if(globalThis.__koopWork)globalThis.__koopWork.run(next)?.catch(error=>{
      if(job!==next)return;
      clear();
      console.warn('KP Taehongdan elevator',error);
    });
    else while(!next.next().done){ /* offline */ }
  }
  function frame(now){
    if(run)art?.pose(now,true);
  }
  return {watch,frame,dispose:clear};
}
