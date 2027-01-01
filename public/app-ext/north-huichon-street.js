// Load the porch only near the hotel. The building stays on the
// worker tile. Use the same height function for feet and the ramps.
import { hotel, lobby } from './north-huichon-form.js';
import { workshop, footprint } from './north-display-kit.js';
import { detail } from './north-huichon-trim.js';
import { forecourt, floor } from './north-huichon-court.js';
import { paint, white } from './north-huichon-paint.js';

const {x,y,z,angle}=hotel,rad=angle*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
const point=(u,v,h)=>({x:x+c*u-s*v,z:z+s*u+c*v,y:y+h,angle});

export function createScenery({T,scene,collider}){
  const bounds=[],surface=footprint(point(lobby,0,0),25.16,-.1,41.1,0);
  let mesh,full=false,cut,job,gone=false;
  surface.floor=(a,b)=>{
    if(!mesh)return;
    const h=floor((a-x)*c+(b-z)*s,(b-z)*c-(a-x)*s);
    if(h!=null)return y+h;
  };
  const bound=(u,v,w,d,l,h)=>bounds.push(footprint(point(u,v,l),w,-d,d,h-l));
  function* build(){
    const kit=workshop(T,256,white);
    yield* detail(kit);
    const blossom=yield* forecourt(kit,bound);
    const start=kit.count;
    blossom();
    yield;
    const map=yield* paint(T);
    const material=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:.39,side:T.DoubleSide});
    mesh=new T.Mesh(kit.finish(),material);
    mesh.name='KP Huichon portico';
    mesh.position.set(x,y,z);mesh.rotation.y=-rad;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    mesh.castShadow=mesh.receiveShadow=true;
    cut=mesh.geometry.index.array.indexOf(start);
    mesh.geometry.setDrawRange(0,full?mesh.geometry.index.count:cut);
    scene.add(mesh);
    collider?.addExtra(bounds);
  }
  const ready=Promise.resolve().then(()=>{
    if(gone)return;
    job=build();
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* tests and static viewers */ }
  });
  function watch(season,now=Date.now()){
    const warm=season?.(now,hotel.lat,y)?.k==='summer';
    if(warm===full||gone)return;
    full=warm;
    if(mesh)mesh.geometry.setDrawRange(0,full?mesh.geometry.index.count:cut);
  }
  function dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(mesh){
      collider?.removeExtra(bounds);
      scene.remove(mesh);
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    }
    mesh=job=null;bounds.length=0;
  }
  return {surface,ready,watch,dispose};
}
