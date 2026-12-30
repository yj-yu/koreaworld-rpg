import {workshop,plotHeight,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {white,print,glow} from './north-sabong-prints.js';
import {walk} from './north-sabong-walk.js';
import {planting} from './north-sabong-trees.js';
import {seasons} from './north-sabong-leaves.js';
import {beds} from './north-sabong-beds.js';
import {cyclist} from './north-sabong-ride.js';
import {bicycles} from './north-sabong-bikes.js';
import {lamps} from './north-sabong-lamps.js';
import {corner} from './north-sabong-corner.js';
import {linen} from './north-sabong-linen.js';
import {sills} from './north-sabong-sills.js';
import {backDoors} from './north-sabong-returns.js';
import {shops} from './north-sabong-shops.js';
import {stops} from './north-sabong-boards.js';

export function createScenery({T,scene,collider,sites:[p],terrain}){
  const {x,z,angle,y}=p,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const bounds=[],steps=[],surface=footprint(p,43,-41,31,4);
  let mesh,job,tint,rider,live=false,gone=false;
  function block(u,h,v,w,d,top,turn=0){
    const at={x:x+u*c-v*s,y:y+h,z:z+u*s+v*c,angle:angle+turn};
    bounds.push(footprint(at,w*.5,-d*.5,d*.5,top));
  }
  surface.floor=(a,b)=>{
    if(!live)return;
    const u=(a-x)*c+(b-z)*s,v=(b-z)*c-(a-x)*s;
    for(const read of steps){
      const h=read(u,v);
      if(h!=null)return y+h;
    }
  };
  function* create(tile){
    const read=plotHeight(243,-466,tile);
    const land=(u,v)=>read(x+u*c-v*s,z+u*s+v*c)-y;
    const k=workshop(T,128,white);
    const west=yield* walk(k,land,steps,false);
    const east=yield* walk(k,land,steps,true);
    yield* stops(k,block,west,east);
    yield* lamps(k,block,west,east);
    yield* corner(k,block,east);
    yield* shops(k);
    yield* backDoors(k,steps,block);
    k.place(-6.332748,.394,-47.003028,-2.890693);
    yield* sills(k);
    yield* linen(k);
    k.place(0,0,0,0);
    yield* bicycles(k,block,west,east);
    const bedsAt=yield* beds(k,block,west,east);
    const count=yield* planting(k,bedsAt);
    const g=k.finish();
    mesh=(yield* parkMesh(T,g)).mesh;
    const m=mesh.material;
    m.map=yield* print(T);
    m.emissiveMap=glow(T);m.emissive.setHex(0xffebbb);m.emissiveIntensity=.19;
    m.alphaTest=.418;m.shadowSide=T.DoubleSide;
    tint=seasons(mesh,g.index.count-count,p.lat,y);
    mesh.name='KP Sabong';
    mesh.position.set(x,y,z);mesh.rotation.y=-r;
    mesh.matrixAutoUpdate=false;mesh.updateMatrix();
    mesh.castShadow=mesh.receiveShadow=true;
    rider=yield* cyclist(T,scene,p,west);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(243,-466).then(data=>{
    if(gone)return;
    job=create(data);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,preset){
    if(!live)return;
    tint(read);
    const h=preset??globalThis.__game?.clockH?.()??12;
    mesh.material.emissiveIntensity=h<6||h>=18?.92:.153;
  }
  return {ready,watch,surface,frame(ms,pos,h){
    rider?.frame(ms,pos,h);
  },dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.map?.dispose();
      mesh.material.emissiveMap?.dispose();mesh.material.dispose();
    }
    rider?.dispose();
    rider=mesh=job=tint=null;bounds.length=steps.length=0;
  }};
}
