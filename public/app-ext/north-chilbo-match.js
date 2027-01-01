import {footprint,workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {X,Z,H} from './north-chilbo-clay.js';
import {formation,period,flight,byPlayer} from './north-chilbo-rally.js';
import {stance} from './north-chilbo-stance.js';
import {clothes} from './north-chilbo-kit.js';
import {stitch} from './north-chilbo-ball.js';

export function* players(T,scene,site,collider){
  const k=workshop(T),parents=[],parts=[];
  for(let i=0;i<formation.length;i++){
    const p=new T.Object3D();
    parents.push(p);
    yield* clothes(k,key=>parts.push([i+'/'+key,[0,0,0],k.count,p]),i);
  }
  parts.push(['ball',[0,0,0],k.count]);
  stitch(k);
  const {mesh,joints,root}=skinned(T,k,parts,null,'KP Chilbo volleyball',
    new T.Vector3(0,1.46,0),9.483);
  const g=mesh.geometry;
  function release(){
    mesh.skeleton.dispose();g.dispose();mesh.material.dispose();
  }
  let ready=false;
  try{
    yield* bindActors(T,mesh,0);
    mesh.material.alphaHash=false;
    ready=true;
  }finally{if(!ready)release();}
  const {x,y,z,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const u=x+X*c-Z*s,v=z+Z*c+X*s;
  mesh.position.set(u,y+H,v);mesh.rotation.y=-r;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  mesh.visible=false;
  const {ball}=joints;
  const pose=parents.map((p,i)=>{
    const j={};
    for(const [key,bone] of Object.entries(joints)){
      if(key.startsWith(i+'/'))j[key.slice(2)]=bone;
    }
    return stance(T,j,p,i);
  });
  const blocks=formation.map(([a,b],i)=>{
    const xs=[a,...byPlayer[i].map(e=>e.x)],zs=[b,...byPlayer[i].map(e=>e.z)];
    const w=Math.max(...xs)-Math.min(...xs),d=Math.max(...zs)-Math.min(...zs);
    const m=Math.min(...xs)+w*.5,n=Math.min(...zs)+d*.5;
    return footprint({x:u+m*c-n*s,z:v+m*s+n*c,y:y+H,angle},w*.5+.319,-d*.5-.321,d*.5+.321,1.828);
  });
  const pref=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let last=-Infinity,still;
  scene.add(mesh);
  function close(){
    if(mesh.visible)collider?.removeExtra(blocks);
    mesh.visible=false;
  }
  function frame(ms,pos){
    const dx=pos.x-u,dz=pos.z-v,d=dx*dx+dz*dz;
    if(d>13225){close();return;}
    const hold=!!pref?.matches;
    if(!mesh.visible){
      const a=dx*c+dz*s,b=dz*c-dx*s;
      if(formation.some(([x,z])=>(a-x)**2+(b-z)**2<2.813))return;
      mesh.visible=true;collider?.addExtra(blocks);
    }else if(still===hold&&(hold||ms>=last&&ms-last<(d>2025?111:d>676?47:26)))return;
    last=ms;still=hold;
    const t=hold?2.671:ms*.001%period;
    flight(t,ball.position);
    ball.rotation.set(t*4*Math.PI/period,t*36*Math.PI/period,t*14*Math.PI/period);
    for(const step of pose)step(t,ball.position);
    root.updateMatrixWorld(true);
  }
  return {frame,close,dispose(){
    close();scene.remove(mesh);globalThis.__koopRest?.discard?.(g);release();
  }};
}
