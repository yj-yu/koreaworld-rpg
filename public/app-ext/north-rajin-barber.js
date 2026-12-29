// Anchor the clipper and comb to the customer's head. Both wrists
// follow their tools while the barber leans towards the chair.
import {reach,skinned} from './north-pedestrian.js';
import {workshop,footprint} from './north-display-kit.js';
import {seat} from './north-rajin-salon.js';
import {bindActors} from './north-rigid-skin.js';
import {returnTrip} from './north-rajin-crossing.js';
import {figures} from './north-rajin-people.js';
const {sin,cos,PI,max}=Math;
const sides=[-1,1];

function haircut(T,j){
  const solve=reach(T),wrist=new T.Vector3();
  const {guest,barber,blouse,blade,comb}=j;
  const anchor=(bone,pivot,x,y,z)=>{
    bone.position.set(x,y,z).applyQuaternion(pivot.quaternion).add(pivot.position);
  };
  return seconds=>{
    const t=seconds*2*PI/8.19;
    const stroke=4*t+.27*sin(t),lift=.5-.5*cos(stroke);
    const away=max(0,-sin(stroke))**2;
    const reach=.072*sin(t*2+.4);
    guest.position.set(0,1.224,.074);
    guest.rotation.set(.139+.047*cos(t),.061*sin(t),-.026*cos(t*2),'YXZ');
    blouse.position.set(.012*sin(t),.782,-.621);
    blouse.rotation.set(.2+reach,.062*sin(t),-.028*cos(t));
    anchor(barber,blouse,0,.601,.055);
    barber.rotation.set(.531+.083*cos(t*2+.126),-.083*sin(t),-.093*cos(t));
    // Follow the nape on the upward stroke. Pull the blade back before
    // bringing it down to the next narrow section.
    const a=-.257+.383*sin(t);
    const z=.13+.006*sin(PI*lift)+.071*away;
    anchor(blade,guest,.111*sin(a),-.041+.101*lift,-z*cos(a));
    blade.quaternion.copy(guest.quaternion);
    blade.rotateY(-a);blade.rotateX(.137+.188*lift+.156*away);
    anchor(comb,guest,.132+.009*cos(2*t),.073+.038*sin(stroke-.6),-.064+.011*cos(stroke));
    comb.quaternion.copy(guest.quaternion);
    comb.rotateX(-.34+.41*cos(stroke));comb.rotateZ(-.52+.15*sin(t));
    for(const side of sides){
      const arm=j['upper'+side],cuff=j['fore'+side];
      anchor(arm,blouse,side*.192,.439,.021);
      const tool=side>0?comb:blade;
      if(side>0)wrist.set(.076,-.065,-.1);
      else wrist.set(-.059,-.141,-.101);
      wrist.applyQuaternion(tool.quaternion).add(tool.position);
      solve(arm,cuff,wrist,.304,.278,.874*side,-1,-.23);
    }
  };
}

export function* neighbours(T,scene,site,collider){
  const k=workshop(T),groups=[];
  const kit={box:k.box,face(a,b,c,d,...style){
    k.face(a,b,c,null,...style);
    if(d)k.face(a,c,d,null,...style);
  }};
  const chair=new T.Object3D();
  yield* figures(kit,key=>groups.push([key,[0,0,0],k.count,chair]));
  const boundary=k.count,walk=yield* returnTrip(T,k,groups,site);
  const {mesh,joints,root}=skinned(T,k,groups,null,'KP Rajin neighbours',
    new T.Vector3(0,.933,6),33);
  function release(){
    mesh.skeleton.dispose();mesh.material.dispose();mesh.geometry.dispose();
  }
  let show;
  try{show=yield* bindActors(T,mesh,boundary);}
  finally{if(!show)release();}
  const cycle=walk(joints);
  const r=site.angle*PI/180,c=cos(r),s=sin(r);
  const [u,v,turn]=seat,angle=site.angle+turn,a=angle*PI/180;
  const x=site.x+u*c-v*s,z=site.z+u*s+v*c,y=site.y+.097;
  const person={x:x+.664*sin(a),y,z:z-.664*cos(a),angle};
  const bounds=[footprint(person,.296,-.238,.289,1.558)];
  chair.position.set(u,.097,v);chair.rotation.y=-turn*PI/180;
  mesh.position.set(site.x,site.y,site.z);mesh.rotation.y=-r;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  scene.add(mesh);mesh.visible=false;
  const motion=haircut(T,joints);
  const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let last=-Infinity,held=false,indoors=false,opacity=0;
  function watch(pos,hour,ms=performance.now()){
    const d=pos?(pos.x-person.x)**2+(pos.z-person.z)**2:Infinity;
    const open=d<(indoors?74:58)**2&&hour>=8.5&&hour<18;
    if(open!==indoors){
      if(open&&d<1.4)return;
      indoors=open;last=-Infinity;show(indoors,opacity);
      if(open)collider?.addExtra(bounds);
      else collider?.removeExtra(bounds);
    }
    if(!open||ms-last<(d<196?32:129))return;
    if(quiet?.matches&&held&&last!==-Infinity)return;
    last=ms;held=!!quiet?.matches;
    motion(held?1.917:ms*.001);
    root.updateMatrixWorld(true);
  }
  function frame(now,pos,hour=globalThis.__game?.clockH?.()??12){
    if(!pos)return;
    const alpha=cycle(now,pos,hour);
    if(alpha==null)return;
    opacity=alpha;show(indoors,opacity);
    if(alpha>0)root.updateMatrixWorld(true);
  }
  return {watch,frame,dispose(){
    if(indoors)collider?.removeExtra(bounds);
    scene.remove(mesh);
    globalThis.__koopRest?.discard?.(mesh.geometry);
    release();
  }};
}
