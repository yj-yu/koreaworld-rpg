import {footprint,workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {worker} from './north-songo-dress.js';
import {stations,grains,motion} from './north-songo-motion.js';

export function* crew(T,scene,site,floor,collider){
  const k=workshop(T),parts=[],groups=[];
  for(let i=0;i<stations.length;i++){
    const parent=new T.Object3D(),joints={};
    const add=key=>{
      parts.push([i+'/'+key,[0,0,0],k.count,parent]);
      joints[key]=null;
    };
    yield* worker(k,add,i);
    if(!i)grains(k,add);
    groups.push({parent,joints});
  }
  const {x,y,z,angle}=site;
  const r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const local=new T.Vector3(-4,1.353,-6.39);
  const {mesh,joints,root}=skinned(T,k,parts,null,'KP Songo harvest',local,3.862);
  const g=mesh.geometry;
  const clear=()=>{mesh.skeleton.dispose();g.dispose();mesh.material.dispose();};
  let bound=false;
  try{
    yield* bindActors(T,mesh,0);
    mesh.material.alphaHash=false;
    bound=true;
  }finally{if(!bound)clear();}
  const steps=groups.map(({parent,joints:keys},i)=>{
    for(const name of Object.keys(keys))keys[name]=joints[i+'/'+name];
    return motion(T,keys,parent,i,floor);
  });
  const bounds=stations.map(([u,v],i)=>footprint({
    x:x+c*u-s*v,z:z+s*u+c*v,y:y+floor(u,v)+(i===2?1.461:0),angle
  },.386,-.29,i===2?.539:.312,i===2?1.039:1.757));
  mesh.position.set(x,y,z);mesh.rotation.y=-r;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  mesh.visible=false;
  scene.add(mesh);
  const pref=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let hold,last=-Infinity;
  function hide(){
    if(mesh.visible)collider?.removeExtra(bounds);
    mesh.visible=false;
  }
  function frame(ms,pos,hour=globalThis.__game?.clockH?.()??12){
    const a=pos.x-x,b=pos.z-z,u=c*a+s*b,v=c*b-s*a;
    const d=(u+4)**2+(v+6.39)**2;
    if(d>10404||hour<7.5||hour>=17.5){hide();return;}
    const still=!!pref?.matches;
    if(!mesh.visible){
      if(stations.some(([x,z])=>(u-x)**2+(v-z)**2<1.178))return;
      collider?.addExtra(bounds);mesh.visible=true;
    }else if(hold===still&&(still||ms>=last&&ms-last<(d>1225?104:23)))return;
    hold=still;last=ms;
    for(const step of steps)step(still?1.48:ms*.001);
    root.updateMatrixWorld(true);
  }
  return {frame,hide,dispose(){
    hide();scene.remove(mesh);
    globalThis.__koopRest?.discard?.(g);clear();
  }};
}
