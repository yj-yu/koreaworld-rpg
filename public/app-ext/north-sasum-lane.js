import {fixtures} from './north-sasum-bars.js';
import {pupils} from './north-sasum-pupils.js';
import {drain} from './north-sasum-drain.js';
import {garden} from './north-sasum-garden.js';
import {season} from './north-sasum-season.js';
import {rubble} from './north-sasum-stone.js';
import {bridge} from './north-sasum-bridge.js';
import {bank} from './north-sasum-bank.js';
import {plotHeight,footprint,workshop} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {paint,blank} from './north-sasum-print.js';
import {frames} from './north-sasum-frames.js';
import {eaves} from './north-sasum-eaves.js';
import {yard} from './north-sasum-yard.js';

export function createScenery({T,terrain,scene,sites:[site],collider}){
  const {x,z,y,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const bounds=[],paths=[];
  let children,playing=false,leaves,job,mesh,map,live=false,dead=false;
  function block(u,h,v,w,d,top,a=0){
    const p={x:x+u*c-v*s,z:z+v*c+u*s,y:y+h,angle:angle+a};
    bounds.push(footprint(p,w*.5,-d*.5,d*.5,top));
  }
  const surface=footprint(site,23,-13,38,6);
  surface.floor=(a,b)=>{
    if(!live)return;
    const u=(a-x)*c+(b-z)*s,v=(b-z)*c-(a-x)*s;
    for(const read of paths){
      const h=read(u,v);
      if(h!=null)return y+h;
    }
  };
  function* build(tile){
    const floor=plotHeight(-54,-245,tile);
    const land=(u,v)=>floor(x+u*c-v*s,z+u*s+v*c)-y;
    const k=workshop(T,256,blank);
    yield* eaves(k);
    frames(k);
    fixtures(k,block);
    yard(k,paths,block);
    bank(k,land,paths,bridge(k,paths,block));
    yield* rubble(k,land);
    yield* drain(k,land);
    const first=yield* garden(k,land,block);
    const geo=k.finish(),bare=geo.index.array.indexOf(first);
    const packed=yield* parkMesh(T,geo,first);
    mesh=packed.mesh;
    leaves=season(mesh,packed.first,bare);leaves('summer',false);
    map=yield* paint(T);
    mesh.material.alphaTest=.39;
    mesh.material.map=map;
    mesh.name='KP Kumsong lakeside school';
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-r;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    children=yield* pupils(T,scene,site);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(-54,-245).then(data=>{
    if(dead)return;
    job=build(data);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,light){
    if(!live)return;
    const key=(typeof read==='function'?read(Date.now(),site.lat,y):read)?.k;
    const mode=globalThis.__game?.weather?.mode;
    const hour=globalThis.__game?.clockH?.()??light??12;
    leaves(key,mode==='snow');
    playing=key!=='bare'&&hour>=8&&hour<16.5&&mode!=='rain'&&mode!=='storm'&&mode!=='snow';
    if(!playing)children.hide();
  }
  function frame(ms,pos){
    if(live&&playing)children.frame(ms,pos);
  }
  return {ready,watch,frame,surface,dispose(){
    if(dead)return;
    dead=true;job?.return();
    children?.dispose();children=null;
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    map?.dispose();mesh=job=map=leaves=null;bounds.length=paths.length=0;
  }};
}
