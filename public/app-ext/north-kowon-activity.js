import {branches} from './north-kowon-grove.js';
import {colours} from './north-kowon-leaves.js';
import {shade} from './north-kowon-shade-trees.js';
import {lane,top} from './north-kowon-lane.js';
import {stand} from './north-kowon-stand.js';
import {canopy} from './north-kowon-shade.js';
import {stop,chair} from './north-kowon-stool.js';
import {cart,X,Z} from './north-kowon-cart.js';
import {coolers} from './north-kowon-coolers.js';
import {height} from './north-kowon-walk.js';
import {court} from './north-kowon-court.js';
import {paper,white} from './north-kowon-print.js';
import {workshop,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';

export function createScenery({T,scene,sites:[site],collider}){
  const {x,z,y,angle}=site,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  let mesh,map,job,live=false,gone=false;
  const bounds=[],day=[];
  const point=(u,h,v,r=0)=>({x:x+u*c-v*s,z:z+v*c+u*s,y:y+h,angle:angle+r});
  const counter=point(X,height(Z),Z);
  const surface=footprint(point(-.32,0,-30),11,-11,12,3.813);
  surface.floor=(a,b)=>{
    if(!live)return;
    const u=(a-x)*c+(b-z)*s,v=(b-z)*c-(a-x)*s;
    if(u>=-2.671&&u<=2.003&&v>=-32.087&&v< -18.087)return y+top(v);
    if(u>=-11.16&&u<=10.54&&v>=-40.509&&v<=-31.291)return y+.016;
  };
  let people,enabled,shown=false,cut,tint,end,last;
  function block(u,h,v,w,d,top,r=0){
    const q=point(u,h,v,r);
    bounds.push(footprint(q,w*.5,-d*.5,d*.5,top));
  }
  function* create(){
    const k=workshop(T,256,white);
    yield* stop(k,block);
    chair(k,block);
    k.place(X,height(Z),Z,0);
    yield* cart(k);
    yield* canopy(k);
    yield* coolers(k);
    block(X,height(Z),Z,1.658,.73,2.231);
    block(X,height(Z),Z-.637,.879,.612,1.782);
    block(X+.989,height(Z),Z-.272,.425,.436,.158);
    day.push(...bounds.splice(0));
    const start=k.count;
    yield* court(k,block);
    yield* lane(k,block);
    const grove=yield* shade(k,block);
    const foliage=k.count;
    yield* branches(k,grove);
    const g=k.finish();
    cut=g.index.array.indexOf(start);end=g.index.array.indexOf(foliage);
    last=g.index.count;g.setDrawRange(cut,last-cut);
    const packed=yield* parkMesh(T,g,foliage);
    mesh=packed.mesh;tint=colours(mesh,packed.first);
    mesh.material.alphaTest=.436;mesh.material.shadowSide=T.BackSide;
    map=yield* paper(T);
    mesh.material.map=map;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.name='KP Kowon courtyard';
    mesh.position.set(x,y,z);mesh.rotation.y=-t;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    yield;
    people=yield* stand(T,scene,counter,map);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  job=create();
  const ready=Promise.resolve().then(()=>{
    if(gone)return;
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function close(){
    if(shown){
      collider?.removeExtra(day);shown=false;people.close();
    }
    if(mesh)mesh.geometry.setDrawRange(cut,last-cut);
  }
  function watch(read,hour=globalThis.__game?.clockH?.()??12){
    if(!live)return;
    const k=typeof read==='function'?read(Date.now(),site.lat,y)?.k:read?.k;
    const mode=globalThis.__game?.weather?.mode;
    const bare=k==='bare'||mode==='snow';
    last=bare?end:mesh.geometry.index.count;
    if(!bare)tint(k);
    enabled=!bare&&hour>=9&&hour<18&&mode!=='rain'&&mode!=='storm';
    if(!enabled||!shown)close();
  }
  function frame(ms,pos){
    if(!live||!enabled||!pos)return;
    const d2=(pos.x-counter.x)**2+(pos.z-counter.z)**2;
    if(!shown){
      if(day.some(q=>pos.x>q.x0-.76&&pos.x<q.x1+.76&&pos.z>q.z0-.76&&pos.z<q.z1+.76))return;
      mesh.geometry.setDrawRange(0,mesh.geometry.index.count);
      collider?.addExtra(day);shown=true;
    }
    people.frame(ms,d2);
  }
  return {ready,surface,watch,frame,dispose(){
    if(gone)return;
    gone=true;job?.return();close();people?.dispose();people=null;
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    map?.dispose();job=mesh=map=tint=null;day.length=bounds.length=0;
  }};
}
