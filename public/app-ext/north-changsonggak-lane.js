import {seller} from './north-changsonggak-seller.js';
import {stand} from './north-changsonggak-stand.js';
import {grove} from './north-changsonggak-grove.js';
import {tint} from './north-changsonggak-season.js';
import {paving} from './north-changsonggak-paving.js';
import {street} from './north-changsonggak-loggia.js';
import {openings} from './north-changsonggak-casement.js';
import {eaves} from './north-changsonggak-fret.js';
import {crest} from './north-changsonggak-crest.js';
import {plotHeight,footprint,workshop} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {paint,blank} from './north-changsonggak-print.js';
import {courses} from './north-changsonggak-caps.js';
import {terrace} from './north-changsonggak-steps.js';
import {gate} from './north-changsonggak-gate.js';

export function createScenery({T,terrain,scene,sites:[site],collider}){
  const {x,z,y,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const bounds=[],paths=[];
  let vendor,leaves,job,mesh,map,live=false,dead=false;
  function block(u,h,v,w,d,top,a=0){
    const p={x:x+u*c-v*s,z:z+v*c+u*s,y:y+h,angle:angle+a};
    bounds.push(footprint(p,w*.5,-d*.5,d*.5,top));
  }
  const surface=footprint(site,36,3,73,5);
  surface.floor=(a,b)=>{
    if(!live)return;
    const u=(a-x)*c+(b-z)*s,v=(b-z)*c-(a-x)*s;
    for(const read of paths){
      const h=read(u,v);
      if(h!=null)return y+h;
    }
  };
  function* build(tiles){
    const north=plotHeight(-156,-321,tiles[0]),south=plotHeight(-156,-320,tiles[1]);
    const land=(u,v)=>{
      const a=x+u*c-v*s,b=z+u*s+v*c;
      return (b< -320000?north:south)(a,b)-y;
    };
    const k=workshop(T,128,blank);
    yield* courses(k);
    yield* crest(k);
    eaves(k);
    gate(k,block);terrace(k,paths,block);
    yield* openings(k);
    yield* paving(k,land,paths);
    yield* street(k,land,block);
    yield;
    const counter=yield* stand(k,land,block);
    const {first,last}=yield* grove(k,land,block);
    const geometry=k.finish(),bare=geometry.index.array.indexOf(first);
    const packed=yield* parkMesh(T,geometry,first);
    mesh=packed.mesh;
    leaves=tint(mesh,packed.first,last-first,bare);leaves('summer',false);
    map=yield* paint(T);
    mesh.material.map=map;mesh.material.alphaTest=.414;
    mesh.name='KP Changsong restaurant court';
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-r;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    vendor=yield* seller(T,scene,site,counter);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=Promise.all([terrain(-156,-321),terrain(-156,-320)]).then(tiles=>{
    if(dead)return;
    job=build(tiles);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,light){
    if(!live)return;
    const key=(typeof read==='function'?read(Date.now(),site.lat,y):read)?.k;
    const mode=globalThis.__game?.weather?.mode;
    leaves(key,mode==='snow');
    const hour=globalThis.__game?.clockH?.()??light??12;
    vendor.close(hour<8||hour>=17||key==='bare'||mode==='snow'||mode==='storm');
  }
  function frame(ms,pos){
    if(live)vendor.frame(ms,pos);
  }
  return {ready,watch,frame,surface,dispose(){
    if(dead)return;
    dead=true;job?.return();
    vendor?.dispose();vendor=null;
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    map?.dispose();mesh=job=map=leaves=null;bounds.length=paths.length=0;
  }};
}
