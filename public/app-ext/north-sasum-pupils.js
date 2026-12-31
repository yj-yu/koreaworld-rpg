import {workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {pupil} from './north-sasum-uniform.js';
import {throwing} from './north-sasum-throw.js';
import {ball} from './north-sasum-ball.js';
import {pass,ends,half} from './north-sasum-pass.js';
import {level} from './north-sasum-yard.js';

const {max,min,hypot,cos,sin,PI}=Math;
export function* pupils(T,scene,site){
  const bodies=[new T.Object3D(),new T.Object3D()],parts=[],k=workshop(T);
  for(const i of [0,1]){
    const add=id=>parts.push([id,[0,0,0],k.count,bodies[i]]);
    yield* pupil(k,add,i);
  }
  parts.push(['ball',[0,0,0],k.count]);ball(k);
  const {root,mesh,joints}=skinned(T,k,parts,null,
    'KP Kumsong playground',new T.Vector3(3.4,.91,10.93),3.368);
  function release(){
    mesh.geometry.dispose();mesh.material.dispose();mesh.skeleton.dispose();
  }
  let opacity;
  try{opacity=yield* bindActors(T,mesh,0);}
  finally{if(!opacity)release();}
  const players=bodies.map((body,i)=>throwing(T,joints,body,i));
  const {x,y,z,angle}=site,r=angle*PI/180,c=cos(r),s=sin(r);
  mesh.position.set(x,y,z);mesh.rotation.y=-r;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  mesh.visible=false;
  scene.add(mesh);
  const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const o={},[a,b]=ends,dx=b[0]-a[0],dz=b[1]-a[1];
  let last=-Infinity,frozen;
  function frame(ms,pos){
    if(!pos){mesh.visible=false;return;}
    const u=(pos.x-x)*c+(pos.z-z)*s-a[0];
    const v=(pos.z-z)*c-(pos.x-x)*s-a[1];
    const t=min(1,max(0,(u*dx+v*dz)/(dx*dx+dz*dz)));
    const d=hypot(u-t*dx,v-t*dz);
    const still=!!motion?.matches;
    // Fade the pair and the whole pass together if the player walks
    // across the yard, including when the ball is over their head.
    const update=!mesh.visible||still!==frozen||!still&&(
      ms<last||ms-last>=(d<18?14:d<41?32:65));
    opacity(false,min(1,max(0,(d-.72)/1.37),max(0,(87-d)/13)));
    if(!mesh.visible||!update)return;
    last=ms;frozen=still;
    const time=still?half-.547:ms*.001;
    pass(time,o);
    for(const play of players)play(o);
    const q=joints.ball;
    q.position.set(o.x,level+o.y,o.z);
    q.rotation.x=(o.d-.454)*1.237;
    q.rotation.z=.171*(o.d-.454);
    root.updateMatrixWorld(true);
  }
  return {frame,hide(){mesh.visible=false;},dispose(){
    scene.remove(mesh);globalThis.__koopRest?.discard?.(mesh.geometry);
    release();
  }};
}
