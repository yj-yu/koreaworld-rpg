// Walking-distance details on Sepho Tableland. The six buildings and
// their openings are in the ordinary worker batches even from far away.
import {plotHeight,workshop,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {barns,homes} from './north-sepho-plans.js';
import {paint,blank} from './north-sepho-paint.js';
import {louvre,porch} from './north-sepho-louvre.js';
import {pens,interior} from './north-sepho-pens.js';
import {pastureFlock} from './north-sepho-flock.js';
import {grass,fence} from './north-sepho-hill.js';
import {water} from './north-sepho-water.js';
import {tools} from './north-sepho-tools.js';
import {wind} from './north-sepho-season.js';
import {apron,tracks} from './north-sepho-lane.js';
import {hay} from './north-sepho-hay.js';

const rad=Math.PI/180;
export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,y,z,angle}=site,c=Math.cos(angle*rad),s=Math.sin(angle*rad);
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000);
  let air,animals,job,mesh,map,entry,gone=false,live=false;
  const bounds=[],surface=footprint({x:x-c*72,z:z-s*72,y,angle},89,-43,10,3);
  surface.floor=(X,Z)=>{
    if(!live)return;
    const u=c*(X-x)+s*(Z-z),v=c*(Z-z)-s*(X-x);
    if(Math.abs(u)<11.96&&v>.56&&v<9.42)return y+.052;
    if(u<-145&&v>-43&&v<-35){
      const h=entry(u,v);
      if(h!=null)return y+h;
    }
  };
  function blocks(q){
    const a=Math.cos(q.angle*rad),b=Math.sin(q.angle*rad);
    return (u,h,v,w,d,top,turn=0)=>{
      const p={x:q.x+a*u-b*v,y:q.y+h,z:q.z+b*u+a*v,angle:q.angle+turn};
      bounds.push(footprint(p,w*.5,-d*.5,d*.5,top));
    };
  }
  function* build(ground){
    const k=workshop(T,224,blank);
    const place=q=>k.place(q.u,q.y-y,q.v,q.yaw);
    yield* interior(k,blocks(site));
    for(const q of barns){
      place(q);
      const hit=blocks(q);
      yield* louvre(k,q);yield* pens(k,hit,q);
      yield* water(k,q,hit);
    }
    for(const q of homes){
      place(q);porch(k,q);tools(k,q,blocks(q));yield;
    }
    k.place(0,0,0,0);
    entry=apron(ground);
    yield* tracks(k,ground,entry);
    yield* hay(k,ground,blocks(site));
    yield* fence(k,ground,blocks(site));
    const start=k.count;
    yield* grass(k,ground);
    const g=k.finish();
    const cut=g.index.array.indexOf(start);
    yield;
    const packed=yield* parkMesh(T,g,start);
    mesh=packed.mesh;
    air=wind(mesh,packed.first,cut);
    air.change('summer');
    map=yield* paint(T);
    mesh.name='KP Sepho pasture';
    mesh.material.map=map;mesh.material.alphaTest=.36;
    mesh.material.shadowSide=T.DoubleSide;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-angle*rad;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    yield;
    animals=yield* pastureFlock(T,scene,site,ground,collider);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(gone)return;
    const read=plotHeight(tx,tz,tile);
    job=build((u,v)=>read(x+c*u-s*v,z+s*u+c*v)-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  let key,source,stamp;
  function watch(read){
    if(!live||!read)return;
    const now=Date.now(),day=Math.floor((now+32400000)/86400000);
    if(source===read&&day===stamp)return;
    key=typeof read==='function'?read(now,site.lat,y).k:read.k;
    air.change(key);source=read;stamp=day;
  }
  function frame(t,pos,hour){
    if(!live||!pos)return;
    air.sway(t,(pos.x-x)**2+(pos.z-z)**2);
    animals.frame(t,pos,hour,key==='bare');
  }
  return {ready,surface,watch,frame,dispose(){
    if(gone)return;
    gone=true;job?.return();animals?.dispose();animals=null;
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    map?.dispose();job=mesh=map=entry=air=null;
  }};
}
