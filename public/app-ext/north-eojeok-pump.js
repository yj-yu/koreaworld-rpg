// The neighbour holds both ends of the pump handle. A short pause
// after three strokes gives time to look down at the valve.
import {workshop,footprint} from './north-display-kit.js';
import {skinned,reach} from './north-pedestrian.js';
import {rod} from './north-moorings.js';
import {neighbour} from './north-eojeok-tailor.js';
import {yard,valve} from './north-eojeok-cycle.js';
const {cos,sin,PI}=Math;
const rubber=0x2c2d2e,brass=0xbc9453,red=0xb34330,steel=0xb3b8b2;
const pole=.366,grip=.108;

function pump(k,part){
  part('pump',[0,0,0]);
  k.box(0,.016,pole-.042,.391,.031,.149,rubber);
  k.barrel(0,pole,[[.021,.064,rubber],[.089,.061,red],[.104,.043,red],
    [.483,.043,brass],[.519,.043,red],[.593,.044,rubber],
    [.611,.048,brass],[.624,.024]],10);
  rod(k,[-.028,.074,pole],[-.096,.074,pole],.022,brass);
  const [x,y,z]=valve;
  const tube=[[-.096,.074,pole],[-.233,.034,.412],[-.362,.013,.459],
    [-.44,.013,.556],[-.451,.013,.664],[-.41,.017,.717],
    [-.345,.052,.74],[-.27,.123,.73],[x,.148,.729],[x,y,z-.048]];
  for(let i=1;i<tube.length;i++)rod(k,tube[i-1],tube[i],.011,rubber);
  rod(k,tube.at(-1),valve,.019,brass);
  part('bar',[0,0,0]);
  k.box(0,-.246,0,.024,.492,.024,steel);
  k.box(0,0,0,.332,.051,.048,0x794627);
  for(const s of [-1,1])k.box(s*grip,0,0,.13,.057,.056,rubber);
}

function movement(T,j){
  const limb=reach(T),origin=j.coat.position;
  const anchor=(p,h,z)=>{
    p.set(p.x,h,z).sub(origin).applyQuaternion(j.coat.quaternion).add(origin);
  };
  return seconds=>{
    const t=seconds%6,stroke=Math.min(t,4.5)*4*PI/3;
    const low=(1-cos(stroke))*.5;
    j.coat.rotation.x=.047+.231*low;
    anchor(j.face.position,1.407,.136);
    j.face.rotation.x=j.coat.rotation.x+.216;
    j.face.rotation.y=t<4.5?0:-.39*sin((t-4.5)*PI/1.5)**2;
    const h=1.049-.318*low;
    j.bar.position.set(0,h,pole);
    for(const s of [-1,1]){
      const a=j['shoulder'+s],b=j['elbow'+s],p=j['grip'+s].position;
      anchor(a.position,1.318,.091);
      p.set(s*grip,h,pole);
      limb(a,b,p,.315,.306,s*.745,-1,-.64);
    }
  };
}

export function* repair(T,scene,collider,site){
  const k=workshop(T),groups=[],part=(id,p)=>groups.push([id,p,k.count]);
  yield* neighbour(k,part);
  pump(k,part);
  yield;
  const {mesh,root,joints}=skinned(T,k,groups,null,'KP Eojeok bicycle pump',
    new T.Vector3(0,.866,.243),1.182);
  const r=site.angle*PI/180,c=cos(r),s=sin(r);
  const x=site.x+c*yard.x-s*yard.z,z=site.z+s*yard.x+c*yard.z;
  const y=site.y+yard.floor,angle=site.angle+yard.angle;
  mesh.position.set(x,y,z);mesh.rotation.y=-angle*PI/180;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  mesh.visible=false;scene.add(mesh);
  const contact=[footprint({x,z,y,angle},.364,-.254,.511,1.721)];
  const animate=movement(T,joints),quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let prev=-Infinity;
  function watch(pos,ms=performance.now()){
    const d=pos?(pos.x-x)**2+(pos.z-z)**2:Infinity;
    const hour=globalThis.__game?.clockH?.()??12;
    const mode=globalThis.__game?.weather?.mode;
    const on=d<(mesh.visible?63:54)**2&&hour>=7&&hour<18&&mode!=='storm'&&mode!=='rain';
    if(mesh.visible!==on){
      if(on&&d<1.48)return;
      if(on)collider?.addExtra(contact);else collider?.removeExtra(contact);
      mesh.visible=on;prev=-Infinity;
    }
    if(!on||ms-prev<(d<529?34:166))return;
    prev=ms;
    animate(quiet?.matches ? .431 : ms*.001);
    root.updateMatrixWorld(true);
  }
  return {watch,dispose(){
    if(mesh.visible)collider?.removeExtra(contact);
    scene.remove(mesh);mesh.skeleton.dispose();
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.dispose();
  }};
}
