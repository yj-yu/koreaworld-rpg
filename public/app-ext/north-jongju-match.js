import {footprint,workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {clothes} from './north-chilbo-kit.js';
import {centre} from './north-jongju-net.js';
import {ends} from './north-jongju-stroke.js';
import {racket,shuttle} from './north-jongju-racket.js';
import {rally} from './north-jongju-rally.js';

export function* match(T,scene,site,collider){
  const k=workshop(T),parts=[],groups=[];
  for(let i=0;i<2;i++){
    const parent=new T.Object3D(),joints={};
    const add=key=>{
      parts.push([i+'/'+key,[0,0,0],k.count,parent]);
      joints[key]=null;
    };
    yield* clothes(k,add,4+i);
    add('racket');racket(k,i);
    groups.push({parent,joints});yield;
  }
  parts.push(['shuttle',[0,0,0],k.count]);
  shuttle(k);
  const [cx,cy,cz]=centre;
  const local=new T.Vector3(cx,cy+2,cz);
  const {mesh,joints,root}=skinned(T,k,parts,null,'KP Jongju badminton',local,6.537);
  const g=mesh.geometry;
  const clear=()=>{mesh.skeleton.dispose();g.dispose();mesh.material.dispose();};
  let game;
  try{
    yield* bindActors(T,mesh,0);
    mesh.material.alphaHash=false;
    groups.forEach(({joints:keys},i)=>{
      for(const name of Object.keys(keys))keys[name]=joints[i+'/'+name];
    });
    game=yield* rally(T,groups,joints.shuttle);
  }finally{if(!game)clear();}

  const {x,y,z,angle}=site;
  const r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const bounds=ends.map(([u,v])=>footprint({
    x:x+c*(cx+u)-s*(cz+v),z:z+s*(cx+u)+c*(cz+v),y:y+cy,angle
  },.377,-.36,.36,1.711));
  mesh.position.set(x,y,z);mesh.rotation.y=-r;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;mesh.visible=false;
  scene.add(mesh);
  const pref=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let hold,last=-Infinity;
  function hide(){
    if(mesh.visible)collider?.removeExtra(bounds);
    mesh.visible=false;
  }
  function frame(ms,pos,hour=globalThis.__game?.clockH?.()??12){
    const a=pos.x-x,b=pos.z-z,u=c*a+s*b-cx,v=c*b-s*a-cz;
    const d=u*u+v*v;
    if(d>13456||hour<7||hour>=18.5){hide();return;}
    const still=!!pref?.matches;
    if(!mesh.visible){
      if(ends.some(([x,z])=>(u-x)**2+(v-z)**2<1.145))return;
      collider?.addExtra(bounds);mesh.visible=true;
    }else if(hold===still&&(still||ms>=last&&ms-last<(d>1600?87:14)))return;
    hold=still;last=ms;
    game.frame(still?.765:ms*.001);
    root.updateMatrixWorld(true);
  }
  return {frame,hide,dispose(){
    hide();scene.remove(mesh);
    globalThis.__koopRest?.discard?.(g);clear();
  }};
}
