import {cycles} from './north-hyoksin-rail.js';
import {shade,canopies} from './north-hyoksin-shade.js';
import {plotHeight,workshop,footprint} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {blank,paint} from './north-hyoksin-paint.js';
import {cladding,vestibule} from './north-hyoksin-cladding.js';
import {header} from './north-hyoksin-rhythm.js';
import {stages,paving} from './north-hyoksin-square.js';
import {shift} from './north-hyoksin-time.js';

function lamps(T){
  const data=new Uint8Array(64*32*4);
  for(let i=60;i<=63;i++)for(let j=25;j<=28;j++)
    data.set([250,185,103,255],4*((31-j)*64+i));
  return new T.DataTexture(data,64,32);
}
const rad=Math.PI/180;
export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,y,z,angle}=site,c=Math.cos(angle*rad),s=Math.sin(angle*rad);
  let actors,mesh,map,job,live=false,gone=false;
  let track,season,leaf,cut,green,source,stamp;
  const bounds=[],surface=footprint(site,31,11,55,14);
  surface.floor=(X,Z)=>{
    if(live){
      const h=track(c*(X-x)+s*(Z-z),c*(Z-z)-s*(X-x));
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
    const k=workshop(T,256,blank);
    const block=blocks(site);
    track=stages(ground);
    yield* cladding(k);
    header(k);yield;
    vestibule(k);yield;
    yield* paving(k,track);
    yield* shade(k,track,block);
    yield* cycles(k,track,block);
    const fixed=k.count;
    yield* canopies(k,track);
    const g=k.finish();
    cut=g.index.array.indexOf(fixed);
    const packed=yield* parkMesh(T,g,fixed);
    leaf=packed.first*3;
    green=g.attributes.color.array.slice(leaf);
    mesh=packed.mesh;
    map=yield* paint(T);
    mesh.material.emissiveMap=lamps(T);
    mesh.material.emissiveMap.needsUpdate=true;
    mesh.material.emissive.setHex(0xffefdb);
    mesh.material.emissiveIntensity=0;
    mesh.name='KP Hyoksin entrance';
    mesh.material.map=map;mesh.material.alphaTest=.344;
    mesh.material.shadowSide=T.DoubleSide;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-angle*rad;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    yield;
    actors=yield* shift(T,scene,site,track,collider);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(Math.floor(x/1000),Math.floor(z/1000)).then(tile=>{
    if(gone)return;
    const read=plotHeight(Math.floor(x/1000),Math.floor(z/1000),tile);
    job=build((u,v)=>read(x+c*u-s*v,z+s*u+c*v)-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,hour){
    if(!live)return;
    const h=hour??globalThis.__game?.clockH?.()??12;
    mesh.material.emissiveIntensity=h>=18||h<6?.859:0;
    const now=Date.now(),day=Math.floor((now+32400000)/86400000);
    if(source===read&&stamp===day)return;
    source=read;stamp=day;
    const k=typeof read==='function'?read(now,site.lat,y).k:read?.k;
    if(k===season)return;
    season=k;
    const g=mesh.geometry,{color}=g.attributes;
    g.setDrawRange(0,k==='bare'?cut:g.index.count);
    if(k==='bare')return;
    color.array.set(green,leaf);
    if(k==='spring'||k==='autumn'){
      for(let i=leaf;i<color.array.length;i+=3){
        const v=color.array[i+1];
        color.array[i]=Math.min(255,v*(k==='spring'?.738:1.179));
        color.array[i+1]=Math.min(255,v*(k==='spring'?1.162:.789));
        color.array[i+2]=v*(k==='spring'?.577:.291);
      }
    }
    color.needsUpdate=true;
  }
  function frame(ms,pos,hour){
    if(live&&pos)actors.frame(ms,pos,hour,season);
  }
  return {ready,surface,watch,frame,dispose(){
    if(gone)return;
    gone=true;job?.return();actors?.dispose();actors=null;
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();
      mesh.material.emissiveMap?.dispose();
      mesh.material.dispose();
    }
    map?.dispose();job=mesh=map=track=green=source=null;
  }};
}
