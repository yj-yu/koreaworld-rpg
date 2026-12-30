import {footprint,plotHeight} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {build} from './north-unhung-build.js';
import {paper,lamps} from './north-unhung-paper.js';

export function createScenery({T,scene,sites:[site],collider,terrain}){
  const {x,z,y,angle}=site,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  const at=(u,h,v,r=0)=>({x:x+u*c-v*s,z:z+u*s+v*c,y:y+h,angle:angle+r});
  const bounds=[],steps=[],surface=footprint(at(85,-11,0),254,-197,123,33);
  let mesh,map,cut,job,live=false,gone=false;
  surface.floor=(a,b)=>{
    if(!live)return;
    const u=(a-x)*c+(b-z)*s,v=(b-z)*c-(a-x)*s;
    for(const read of steps){
      const h=read(u,v);
      if(h!=null)return y+h;
    }
  };
  function block(u,h,v,w,d,height,r=0){
    bounds.push(footprint(at(u,h,v,r),w*.5,-d*.5,d*.5,height));
  }
  function circle(u,h,v,r,height){
    const p=at(u,h,v),b=footprint(p,r,-r,r,height);
    b.x0=p.x-r;b.x1=p.x+r;b.z0=p.z-r;b.z1=p.z+r;
    b.pts=[];
    for(let i=0;i<32;i++){
      const a=t+i*Math.PI/16;
      b.pts.push(p.x+r*Math.cos(a),p.z+r*Math.sin(a));
    }
    bounds.push(b);
  }
  function* create(read){
    const {g,summer}=yield* build(T,block,circle,steps,read);
    cut=g.index.array.indexOf(summer);
    const packed=yield* parkMesh(T,g);
    mesh=packed.mesh;
    map=yield* paper(T);
    mesh.material.map=map;
    mesh.material.alphaTest=.43;
    mesh.material.emissiveMap=lamps(T);
    mesh.material.emissive.setHex(0xffddb4);
    mesh.material.emissiveIntensity=0;
    mesh.material.shadowSide=T.BackSide;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.name='KP Unhung nursery';
    mesh.position.set(x,y,z);mesh.rotation.y=-t;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    yield;
    scene.add(mesh);collider?.addExtra(bounds);live=true;
  }
  const ready=terrain(-100,-199).then(tile=>{
    if(gone||!tile)return;
    const land=plotHeight(-100,-199,tile);
    job=create((u,v)=>land(x+c*u-s*v,z+s*u+c*v)-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,hour=globalThis.__game?.clockH?.()??12){
    if(!live)return;
    const k=typeof read==='function'?read(Date.now(),site.lat,y)?.k:read?.k;
    const bare=k==='bare'||globalThis.__game?.weather?.mode==='snow';
    const g=mesh.geometry,n=bare?cut:g.index.count;
    if(g.drawRange.count!==n)g.setDrawRange(0,n);
    mesh.material.emissiveIntensity=hour>=18||hour<6?.84:0;
  }
  return {ready,surface,watch,dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(live){scene.remove(mesh);collider?.removeExtra(bounds);live=false;}
    if(mesh){
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.emissiveMap?.dispose();mesh.material.dispose();
    }
    map?.dispose();job=mesh=map=null;steps.length=bounds.length=0;
  }};
}
