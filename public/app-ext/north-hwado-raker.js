import {workshop,footprint} from './north-display-kit.js';
import {skinned,reach} from './north-pedestrian.js';
import {person} from './north-hwado-person.js';

const {PI,sin,cos,sqrt}=Math;
const both=[-1,1];
const liftPhase=x=>x*x*(3-2*x);

// Solve back from the two grips on a single rigid handle. With
// planted feet the body leans forward around the hips. The board
// rests on the pan during the pull and clears it on the return.
function motion(T,j){
  const limb=reach(T),up=new T.Vector3(0,1,0),axis=new T.Vector3();
  const tip=j.rake.position,pivot=j.jacket.position;
  return t=>{
    const phase=(t%4.76)/4.76;
    const push=phase<.421;
    const q=push?phase/.421:(1-phase)/.579;
    const e=liftPhase(q),lift=push?4*e*(1-e):0;
    const turn=.075+.194*e-.053*lift;
    j.jacket.rotation.x=turn;
    j.cap.position.set(0,.622,.305).applyQuaternion(j.jacket.quaternion).add(pivot);
    j.cap.rotation.set(.108+.191*e,.081-.239*e,.038*sin(t*1.32));
    const dx=.57-.062*e,dz=-.436-.042*e;
    axis.set(dx,sqrt(1-dx*dx-dz*dz),dz);
    tip.set(-.59-.058*e,.005+.133*lift,.975+.332*e);
    j.pole.position.copy(tip);
    j.pole.quaternion.setFromUnitVectors(up,axis);
    j.rake.rotation.y=-.1+.167*e;
    j.wake.position.set(tip.x,.002,tip.z);
    j.wake.rotation.y=j.rake.rotation.y;
    const crest=.026+.974*(1-Math.min(1,lift*6));
    j.wake.scale.set(1,crest,crest);
    for(const n of both){
      const a=j['sleeve'+n],b=j['forearm'+n],hand=j['grip'+n];
      a.position.set(n*.208,.501,.257).applyQuaternion(j.jacket.quaternion).add(pivot);
      hand.position.copy(tip).addScaledVector(axis,n<0?1.176:1.56);
      hand.quaternion.copy(j.pole.quaternion);
      limb(a,b,hand.position,.323,.31,.804*n,-.916,-.577);
    }
  };
}

export function* raker(T,scene,site,collider,marks){
  const k=workshop(T),groups=[];
  const part=(name,p)=>groups.push([name,p,k.count]);
  const pieces=person({box:k.box,face(a,b,c,d,...style){
    k.face(a,b,c,null,...style);
    if(d)k.face(a,c,d,null,...style);
  }},part);
  yield* pieces;
  const {mesh,joints,root}=skinned(T,k,groups,null,'KP Hwado raker',new T.Vector3(-.325,.867,.389),1.955);
  const r=site.angle*PI/180,c=cos(r),s=sin(r),angle=site.angle+112;
  const x=site.x+5.773*c+10.108*s,z=site.z+5.773*s-10.108*c,y=site.y+.037;
  const bounds=[footprint({x,z,y,angle},.42,-.321,.497,1.694)];
  mesh.position.set(x,y,z);mesh.rotation.y=-angle*PI/180;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;mesh.visible=false;
  scene.add(mesh);
  let last=-Infinity,frozen=false;
  const swing=motion(T,joints);
  const motionQuery=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  function watch(season,hour,pos,ms=performance.now()){
    const d=pos?(pos.x-x)**2+(pos.z-z)**2:Infinity;
    const mode=globalThis.__game?.weather?.mode;
    const dry=mode!=='storm'&&mode!=='rain'&&mode!=='snow';
    const show=d<(mesh.visible?76:62)**2&&season!=='bare'&&dry&&hour>=7&&hour<18.25;
    if(mesh.visible!==show){
      if(show&&d<1.71)return;
      mesh.visible=show;last=-Infinity;
      if(show)collider?.addExtra(bounds);
      else collider?.removeExtra(bounds);
    }
    if(!show||ms-last<(d<484?37:157))return;
    if(motionQuery?.matches&&frozen&&last!==-Infinity)return;
    frozen=!!motionQuery?.matches;
    last=ms;
    swing(frozen?3.135:ms*.001);
    root.updateMatrixWorld(true);
    marks.pose(joints);
  }
  return {watch,get visible(){return mesh.visible;},get frame(){return last;},dispose(){
    if(mesh.visible)collider?.removeExtra(bounds);
    scene.remove(mesh);mesh.skeleton.dispose();
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.dispose();
  }};
}
