import {grove} from './north-chilbo-pines.js';
import {players} from './north-chilbo-match.js';
import {workshop,plotHeight,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {clay,apron,blank,X,Z,H} from './north-chilbo-clay.js';
import {canvas} from './north-chilbo-canvas.js';
import {net} from './north-chilbo-net.js';
import {benches} from './north-chilbo-bench.js';

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,z,y,angle}=site,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  const spot=(u,h,v)=>({x:x+c*u-s*v,z:z+c*v+s*u,y:y+h,angle});
  const bounds=[],surface=footprint(spot(X,H-2,Z),12.47,-7.986,7.986,6);
  let match,enabled,job,floor,map,mesh,live=false,gone=false;
  surface.floor=(u,v)=>{
    if(!live)return;
    const h=floor((u-x)*c+(v-z)*s,(v-z)*c-(u-x)*s);
    if(h!=null)return y+h;
  };
  function block(u,h,v,w,d,top){
    bounds.push(footprint(spot(X+u,H+h,Z+v),w*.5,-d*.5,d*.5,top));
  }
  function* create(read){
    floor=clay(read);
    const k=workshop(T,256,blank);
    yield* apron(k,floor);
    net(k,block);yield;
    yield* benches(k,floor,block);
    yield* grove(k,read,block);
    mesh=(yield* parkMesh(T,k.finish())).mesh;
    map=yield* canvas(T);
    mesh.material.map=map;
    mesh.material.alphaTest=.457;
    mesh.material.shadowSide=T.BackSide;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.name='KP Chilbo court';
    mesh.position.set(x,y,z);mesh.rotation.y=-t;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    yield;
    match=yield* players(T,scene,site,collider);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(241,-385).then(tile=>{
    if(gone||!tile)return;
    const land=plotHeight(241,-385,tile);
    job=create((u,v)=>land(x+u*c-v*s,z+v*c+u*s)-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,hour=globalThis.__game?.clockH?.()??12){
    if(!live)return;
    const k=typeof read==='function'?read(Date.now(),site.lat,y)?.k:read?.k;
    const mode=globalThis.__game?.weather?.mode;
    enabled=k!=='bare'&&hour>=9&&hour<17&&mode!=='rain'&&mode!=='storm'&&mode!=='snow';
    if(!enabled)match.close();
  }
  function frame(ms,pos){
    if(live&&enabled&&pos)match.frame(ms,pos);
  }
  return {ready,surface,watch,frame,dispose(){
    if(gone)return;
    gone=true;job?.return();match?.dispose();match=null;
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    map?.dispose();job=mesh=map=floor=null;bounds.length=0;
  }};
}
