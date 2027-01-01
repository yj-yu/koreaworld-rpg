import {footprint,workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {people} from './north-onjong-outfit.js';
import {pose,marks} from './north-onjong-motion.js';

export function* welcome(T,scene,site,read,collider){
  const k=workshop(T),parts=[],parents=[];
  for(let i=0;i<marks.length;i++){
    const parent=new T.Object3D();
    parents.push(parent);
    yield* people(k,name=>parts.push([i+'/'+name,[0,0,0],k.count,parent]),i);
  }
  const h=read(0,18.5);
  const {mesh,root,joints}=skinned(T,k,parts,null,'KP Onjong welcome',
    new T.Vector3(0,h+.883,18.5),3.076);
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
  mesh.position.set(x,y,z);mesh.rotation.y=-r;
  mesh.matrixAutoUpdate=false;mesh.updateMatrix();
  const steps=parents.map((p,i)=>{
    const j={};
    for(const [key,bone]of Object.entries(joints)){
      if(key.startsWith(i+'/'))j[key.slice(2)]=bone;
    }
    return pose(T,j,p,i,read);
  });
  const blocks=marks.map(([u,v,a])=>footprint(
    {x:x+c*u-s*v,z:z+s*u+c*v,y:y+read(u,v),angle:angle+a},.43,-.367,.566,1.804));
  const pref=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let last=-Infinity,still;
  mesh.visible=false;
  scene.add(mesh);
  function close(){
    if(mesh.visible)collider?.removeExtra(blocks);
    mesh.visible=false;
  }
  function frame(ms,pos,hour=globalThis.__game?.clockH?.()??12){
    const dx=pos.x-x,dz=pos.z-z;
    const u=dx*c+dz*s,v=dz*c-dx*s;
    const d=u*u+(v-18.5)**2;
    if(d>10000||hour<9||hour>=16){close();return;}
    const hold=!!pref?.matches;
    if(!mesh.visible){
      if(marks.some(([a,b])=>(u-a)**2+(v-b)**2<1.284))return;
      mesh.visible=true;collider?.addExtra(blocks);
    }else if(still===hold&&(hold||ms>=last&&ms-last<(d>1296?108:33)))return;
    still=hold;last=ms;
    for(const step of steps)step(hold?.394:ms*.001);
    root.updateMatrixWorld(true);
  }
  return {frame,close,dispose(){
    close();scene.remove(mesh);globalThis.__koopRest?.discard?.(g);release();
  }};
}
