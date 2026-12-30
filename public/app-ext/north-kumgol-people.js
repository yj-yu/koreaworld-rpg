import {footprint,workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {clothes} from './north-kumgol-work.js';
import {u as stall,v as booth} from './north-kumgol-stand.js';
import {pose,marks} from './north-kumgol-motion.js';

export function* vendors(T,scene,site,read,walk,collider){
  const k=workshop(T),parts=[],parents=[];
  for(let i=0;i<marks.length;i++){
    const parent=new T.Object3D();
    parents.push(parent);
    yield* clothes(k,name=>parts.push([i+'/'+name,[0,0,0],k.count,parent]),i);
  }
  const h=read(stall,booth);
  const {mesh,root,joints}=skinned(T,k,parts,null,'KP Kumgol street',
    new T.Vector3(stall,h+.89,booth-1.63),3.518);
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
    return pose(T,j,p,i,read,walk);
  });
  const blocks=marks.slice(1).map(([u,v,a])=>footprint(
    {x:x+c*u-s*v,z:z+s*u+c*v,y:y+read(u,v),angle:angle+a},.628,-.354,.977,1.895));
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
    const d=(u-stall)**2+(v-booth)**2;
    if(d>12544||hour<8||hour>=17||globalThis.__game?.weather?.mode==='storm'){close();return;}
    const hold=!!pref?.matches;
    if(!mesh.visible){
      if(marks.some(([a,b])=>(u-a)**2+(v-b)**2<2.158))return;
      mesh.visible=true;collider?.addExtra(blocks);
    }else if(still===hold&&(hold||ms>=last&&ms-last<(d>1296?108:33)))return;
    still=hold;last=ms;
    for(const step of steps)step(hold?.207:ms*.001);
    root.updateMatrixWorld(true);
  }
  return {frame,close,dispose(){
    close();scene.remove(mesh);globalThis.__koopRest?.discard?.(g);release();
  }};
}
