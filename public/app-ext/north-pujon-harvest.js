// The ox, cart, load and picker share one skeleton. Use the same
// wheels and harness as Gaepung with the animal standing at rest.
import {workshop,footprint} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {animal} from './north-gaepung-cattle.js';
import {wagon} from './north-gaepung-cart.js';
import {freight} from './north-pujon-cargo.js';
import {rest,ox} from './north-pujon-rest.js';
import {picker} from './north-pujon-smock.js';
import {sort,position} from './north-pujon-sorting.js';

const {sin,cos,PI}=Math;
export function* party(T,scene,site,g,collider){
  const k=workshop(T),parts=[],oxen=new T.Object3D(),person=new T.Object3D();
  const skull=new T.Object3D();
  oxen.add(skull);
  const add=(key,parent=oxen,at=[0,0,0])=>parts.push([key,at,k.count,parent]);
  const nose=yield* animal(k,add,skull);
  for(let i=0;i<7;i++){
    add('latch'+i);
    k.box(.5,0,0,1,.022,.025,0xa58a65);
  }
  yield* wagon(k,add);
  yield* freight(k);
  yield* picker(k,name=>add(name,person));
  const {mesh,root,joints:j}=skinned(T,k,parts,null,'KP Pujon harvest',
    new T.Vector3(1.4,g(...ox)+.87,22.21),4.16);
  function release(){
    mesh.skeleton.dispose();mesh.geometry.dispose();mesh.material.dispose();
  }
  let ready=false;
  try{
    yield* bindActors(T,mesh,0);
    // All parts come and go together, without a separate fade.
    // Store just the three opaque channels in the final buffer.
    const g=mesh.geometry,attr=g.attributes.color;
    const tone=new Uint16Array(attr.count*3);
    for(let i=0;i<attr.count;i++){
      for(let j=0;j<3;j++)tone[3*i+j]=attr.array[4*i+j];
      if((i&4095)===4095)yield;
    }
    g.setAttribute('color',new T.BufferAttribute(tone,3,true));
    mesh.material.alphaHash=false;
    ready=true;
  }finally{if(!ready)release();}
  const floor=(u,v)=>g(u,v)+.044;
  const stand=rest(T,j,oxen,skull,nose,floor),pose=sort(T,j,person,floor);
  const {x,z,y,angle}=site,r=angle*PI/180,c=cos(r),s=sin(r);
  mesh.position.set(x,y,z);mesh.rotation.y=-r;
  mesh.matrixAutoUpdate=false;mesh.updateMatrix();
  mesh.visible=false;scene.add(mesh);
  const partsAt=[[.211,ox[1],2.432,1.883],[ox[0],ox[1],2.953,1.146],
    [position[0],position[1],.756,.726]];
  const boxes=partsAt.map(([u,v,w,d])=>footprint({
    x:x+u*c-v*s,z:z+u*s+v*c,y:y+g(u,v)-.209,angle
  },w*.5,-d*.5,d*.5,2.28));
  const media=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let last=-Infinity,frozen=false;
  function clear(){
    if(mesh.visible)collider?.removeExtra(boxes);
    mesh.visible=false;
  }
  return {frame(ms,pos,hour=globalThis.__game?.clockH?.()??12,ripened){
    const dx=pos.x-x,dz=pos.z-z,u=c*dx+s*dz,v=c*dz-s*dx;
    const w=globalThis.__game?.weather?.mode,d=(v-22.21)**2+(u-1.4)**2;
    if(!ripened||hour<7||hour>=17.5||d>10816||w==='rain'||w==='snow'||w==='storm'){
      clear();return;
    }
    const hold=!!media?.matches;
    if(mesh.visible&&((hold&&frozen)||ms>=last&&ms-last<(d>2304?79:24)))return;
    if(!mesh.visible){
      if(partsAt.some(([x,z,a,b])=>Math.abs(u-x)<a*.5+.43&&Math.abs(v-z)<b*.5+.43))return;
      collider?.addExtra(boxes);
    }
    frozen=hold;last=ms;mesh.visible=true;
    const t=hold?2.491:ms*.001;
    stand(t);pose(t);root.updateMatrixWorld(true);
  },dispose(){
    clear();scene.remove(mesh);
    globalThis.__koopRest?.discard?.(mesh.geometry);release();
  }};
}
