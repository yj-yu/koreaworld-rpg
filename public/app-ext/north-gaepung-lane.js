// Gaepung. One display for the north and south sides of the track.
// Start and release the print, harvest colliders and bones together.
import {plotHeight,workshop,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {paper,blank} from './north-gaepung-print.js';
import {path,footing} from './north-gaepung-way.js';
import {clippings,plotsOfRice,ears} from './north-gaepung-rice.js';
import {drying} from './north-gaepung-hay.js';
import {seasons} from './north-gaepung-season.js';
import {passage} from './north-gaepung-trip.js';

export function createScenery({T,scene,collider,terrain,sites:[site]}){
  const {x,y,z,angle}=site,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000);
  const solid=[],bound=[];
  let mesh,job,map,trip,air,deck,live=false,hay=false,gone=false;
  const surface=footprint(site,87,-8,6,1);
  surface.floor=(u,v)=>{
    if(!live)return;
    const h=deck.lip((u-x)*c+(v-z)*s,(v-z)*c-(u-x)*s);
    if(h!=null)return y+h;
  };
  function block(u,h,v,w,d,high,straw=false){
    const box={x:x+u*c-v*s,z:z+u*s+v*c,y:y+h,angle};
    (straw?bound:solid).push(footprint(box,w*.5,-d*.5,d*.5,high));
  }
  function* build(land){
    deck=footing(land);
    const k=workshop(T,240,blank);
    yield* ears(k,land,true);
    const cut=k.count;
    yield* path(k,land,block,deck.lip);
    yield* plotsOfRice(k,land);
    yield* clippings(k,land);
    const tall=k.count;
    yield* ears(k,land,false);
    const harvest=k.count;
    yield* drying(k,land,block);
    const g=k.finish();
    const index=n=>g.index.array.indexOf(n);
    const spans=[index(cut),index(tall),index(harvest)];
    yield;
    const packed=yield* parkMesh(T,g);
    mesh=packed.mesh;
    mesh.name='KP Gaepung paddy lane';
    map=yield* paper(T);
    mesh.material.map=map;mesh.material.alphaTest=.39;
    mesh.material.shadowSide=T.DoubleSide;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-a;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    air=yield* seasons(T,mesh,land,...spans);
    air.change('summer');
    trip=yield* passage(T,scene,site,deck.lane);
    scene.add(mesh);collider?.addExtra(solid);live=true;
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(gone)return;
    const read=plotHeight(tx,tz,tile);
    job=build((u,v)=>read(x+u*c-v*s,z+v*c+u*s)-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  let source,stamp;
  function watch(read,hour,pos){
    if(!live||!read)return;
    const now=Date.now(),day=Math.floor((now+32400000)/86400000);
    if(source===read&&day===stamp)return;
    const k=typeof read==='function'?read(now,site.lat,y).k:read.k;
    const show=k==='autumn';
    if(show!==hay){
      if(show){
        if(pos&&bound.some(b=>pos.x>b.x0-.46&&pos.x<b.x1+.46&&
          pos.z>b.z0-.46&&pos.z<b.z1+.46))return;
        collider?.addExtra(bound);
      }else collider?.removeExtra(bound);
      hay=show;
    }
    air.change(k);source=read;stamp=day;
  }
  function frame(now,pos,hour){
    if(!live||!pos)return;
    air.breeze(now,(pos.x-x)**2+(pos.z-z)**2);
    trip.frame(now,pos,hour);
  }
  return {ready,surface,watch,frame,dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(live){
      if(hay)collider?.removeExtra(bound);
      collider?.removeExtra(solid);
      scene.remove(mesh);live=false;
    }
    trip?.dispose();
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    map?.dispose();
    mesh=trip=deck=air=map=job=null;
  }};
}
