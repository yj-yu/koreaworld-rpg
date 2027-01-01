// Hoeryong Food Street. Group the relief, pavement, facades and lamps
// in a local frame. Release the surface with the shop walls.
import {plotHeight,workshop,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {paving,pavement} from './north-hoeryong-pavement.js';
import {blank,paint,glow} from './north-hoeryong-paint.js';
import {frontage,outlets} from './north-hoeryong-form.js';
import {avenue} from './north-hoeryong-avenue.js';
import {details} from './north-hoeryong-details.js';
import {tables} from './north-hoeryong-tables.js';
import {supper} from './north-hoeryong-bowls.js';
import {kitchen} from './north-hoeryong-kitchen.js';
import {parlour} from './north-hoeryong-room.js';
import {shift} from './north-hoeryong-shift.js';
import {posts,trunks,canopy} from './north-hoeryong-verge.js';

export function createScenery({T,scene,sites:[site],collider,terrain}){
  const {x,z,angle,y}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000);
  const bounds=[],surface=footprint(site,139,-25,-7,3);
  let actors,deck,mesh,job,map,gone=false,live=false,leaf,first,bare,interior;
  surface.floor=(a,b)=>{
    if(!live)return;
    const h=deck.height((a-x)*c+(b-z)*s,(b-z)*c-(a-x)*s);
    if(h!=null)return h+y;
  };
  function block(u,h,v,w,d,top,a=0){
    bounds.push(footprint({x:x+u*c-v*s,z:z+u*s+v*c,y:y+h,angle:angle+a},w/2,-d/2,d/2,top));
  }
  function* make(land){
    const k=workshop(T,320,blank);
    deck=paving(land);
    const bays=frontage(deck);
    yield* tables(k,block);
    yield* supper(k);
    yield* kitchen(k,block);
    const near=k.count;
    yield* parlour(k,block);
    yield* pavement(k,deck);
    yield* outlets(k,block,bays);
    yield* details(k,deck,block,bays);
    yield* avenue(k,block,land);
    yield* posts(k,deck,block);
    const crowns=yield* trunks(k,deck,block);
    const start=k.count;
    yield* canopy(k,crowns);
    const g=k.finish();
    bare=g.index.array.indexOf(start);
    interior=g.index.array.indexOf(near);
    yield;
    const packed=yield* parkMesh(T,g,start);
    mesh=packed.mesh;first=packed.first*3;
    leaf=g.attributes.color.array.slice(first);
    map=yield* paint(T);
    mesh.name='KP Hoeryong food street';
    mesh.material.map=map;mesh.material.alphaTest=.356;
    mesh.material.emissiveMap=glow(T);
    mesh.material.emissive.setHex(0xffeee6);
    mesh.material.emissiveIntensity=0;
    mesh.material.shadowSide=T.DoubleSide;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-r;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    yield;
    actors=yield* shift(T,scene,site,deck,collider);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(gone)return;
    const read=plotHeight(tx,tz,tile);
    job=make((u,v)=>read(x+u*c-v*s,z+u*s+v*c)-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  let source,year,season,nearby=true;
  function watch(read,hour,pos){
    if(!live)return;
    const h=hour??globalThis.__game?.clockH?.()??12;
    mesh.material.emissiveIntensity=h>=18||h<5.5?.903:0;
    const now=Date.now(),day=Math.floor((now+32400000)/86400000);
    const g=mesh.geometry;
    if(read!==source||day!==year){
      source=read;year=day;
      const k=typeof read==='function'?read(now,site.lat,y).k:read?.k;
      if(k!==season){
        season=k;
        const col=g.attributes.color;
        col.array.set(leaf,first);
        if(k==='spring'||k==='autumn'){
          for(let j=first;j<col.array.length;j+=3){
            const autumn=k==='autumn',v=col.array[j+1];
            col.array[j]=v*(autumn?2.12:1.083);
            col.array[j+1]=v*(autumn?.983:1.25);
            col.array[j+2]=v*(autumn?.25:.4);
          }
        }
        col.needsUpdate=true;
      }
    }
    const reach=nearby?103:85;
    nearby=!pos||(pos.x-x)**2+(pos.z-z)**2<reach*reach;
    const start=nearby?0:interior;
    g.setDrawRange(start,(season==='bare'?bare:g.index.count)-start);
  }
  return {ready,surface,watch,frame(now,pos,hour){actors?.frame(now,pos,hour);},dispose(){
    if(gone)return;
    gone=true;job?.return();actors?.dispose();actors=null;
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();
      mesh.material.emissiveMap?.dispose();mesh.material.dispose();
    }
    map?.dispose();mesh=map=job=deck=leaf=null;
  }};
}
