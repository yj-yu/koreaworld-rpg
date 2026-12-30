import {plotHeight,footprint,workshop} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {paint,white} from './north-munak-swatch.js';
import {pasture} from './north-munak-pasture.js';
import {plot} from './north-munak-plot.js';
import {season} from './north-munak-seasons.js';

export function createScenery({T,terrain,scene,sites:[site],collider}){
  const {x,z,y,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const bounds=[],paths=[];
  let actors,harvest,awake=false,job,mesh,map,change,live=false,dead=false;
  function block(u,h,v,w,d,top,a=0){
    const p={x:x+u*c-v*s,z:z+v*c+u*s,y:y+h,angle:angle+a};
    bounds.push(footprint(p,w*.5,-d*.5,d*.5,top));
  }
  const surface=footprint(site,64,-44,49,5);
  surface.floor=(a,b)=>{
    if(!live)return;
    const u=(a-x)*c+(b-z)*s,v=(b-z)*c-(a-x)*s;
    for(const read of paths){
      const h=read(u,v);
      if(h!=null)return y+h;
    }
  };
  function* build(tile){
    const floor=plotHeight(-59,-405,tile);
    const land=(u,v)=>floor(x+u*c-v*s,z+u*s+v*c)-y;
    const k=workshop(T,64,white);
    const {ground,pastureFloor,off,leafEnd,fields,last}=yield* plot(k,land,paths,block);
    const g=k.finish();
    const a=g.index.array.indexOf(fields),cut=g.index.array.indexOf(last);
    const bare=g.index.array.indexOf(off),tips=g.index.array.indexOf(leafEnd);
    mesh=(yield* parkMesh(T,g)).mesh;
    change=season(mesh,bare,tips,cut,a);
    change(false,'summer',false);
    map=yield* paint(T);
    mesh.material.map=map;mesh.material.alphaTest=.41;
    mesh.material.shadowSide=T.DoubleSide;
    mesh.name='KP Munak lane';
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-r;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    actors=yield* pasture(T,scene,site,pastureFloor,ground);
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(-59,-405).then(data=>{
    if(dead)return;
    job=build(data);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read){
    if(!live)return;
    const phase=typeof read==='function'?read(Date.now(),site.lat,y)?.k:read?.k;
    const weather=globalThis.__game?.weather?.mode;
    const fine=weather!=='rain'&&weather!=='storm'&&weather!=='snow';
    harvest=phase==='autumn'&&fine;
    const winter=phase==='bare'||weather==='snow';
    awake=phase!=='bare'&&fine;
    if(!awake)actors.hide();
    change(winter,phase,harvest);
  }
  function frame(ms,pos,hour){
    if(live&&awake)actors.frame(ms,pos,hour,harvest);
  }
  return {ready,watch,frame,surface,dispose(){
    if(dead)return;
    dead=true;job?.return();actors?.dispose();actors=null;
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    map?.dispose();mesh=job=map=change=null;bounds.length=paths.length=0;
  }};
}
