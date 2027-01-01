// Estimated farm residences on the red roof rows at Taechong-ri.
// See docs/NORTH_PHOTOS.md#taechong-houses for the source limits.
import {workshop,footprint,plotHeight} from './north-display-kit.js';
import {paint,white} from './north-taechong-paint.js';
import {dwelling} from './north-taechong-house.js';
import {enclosure,seedlings,wallX,wallZ,gateL,gateR} from './north-taechong-yard.js';
import {finishes,windows} from './north-taechong-lights.js';

const limit=12;
function* template(T,close,count){
  const kit=workshop(T,512,white),roofs=[],tag=finishes(kit);
  yield* dwelling(kit,close,uv=>roofs.push([kit.count,uv]));
  yield* enclosure(kit,close);
  const first=kit.count;
  seedlings(kit,close);
  const g=kit.finish();
  // Preserve both sloping valleys and keep their UVs continuous.
  for(const [start,uv]of roofs)for(const [i,[u,v]]of uv.entries()){
    g.attributes.uv.setXY(start+i,u/512,1-v/512);
  }
  tag(T,g,count);
  g.userData.harvest=g.index.array.indexOf(first);
  return g;
}

function* placeHouses(T,site,ground,houses,obstacles){
  const {x,z,y,angle}=site,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const point=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
  const light=[0xfffffc,0xfff5ea,0xeef0fa,0xfaf5ed,0xfff8f6,0xf7f7ed];
  for(const [k,[u,v]] of site.clear.entries()){
    const w=1+.018*Math.sin(k*11),d=1+.013*Math.cos(k*13);
    const [px,pz]=point(u,v);
    // The plinth takes up the slight slope. Set the height at the gate
    // and under the beds, where the walking surface meets the paving.
    let h=-Infinity;
    for(const du of [-6.4,-2.3,2.96,6])for(const dv of [4.29,6,7.53]){
      h=Math.max(h,ground(...point(u+w*du,v+d*dv)));
    }
    const mat=new T.Matrix4().makeRotationY(-a);
    mat.scale(new T.Vector3(w,1,d)).setPosition(px-x,h-y,pz-z);
    houses.push({k,x:px,z:pz,matrix:mat,colour:new T.Color(light[7*k%light.length]),near:false});
    function block(l,r,b,f,top){
      const [x,z]=point(u+w*(l+r)*.5,v+d*(f+b)*.5);
      const box=footprint({x,z,y:h,angle},w*(r-l)*.5,d*(b-f)*.5,d*(f-b)*.5,top);
      box.low=h-.49;
      obstacles.push(box);
    }
    block(-5.65,5.65,-6,1,4.95);
    block(-.05,5.65,1,3.62,4.95);
    block(-3.62,-1.08,1,2.65,.61);
    block(-6.13,-4.14,1.31,2.43,.78);
    for(const sign of [-1,1]){
      const t=sign*wallX;
      block(t-.16,t+.16,-wallZ,wallZ,1.3);
    }
    block(-wallX,wallX,-wallZ-.19,-wallZ+.123,1.3);
    block(-wallX,gateL+.163,wallZ-.161,wallZ+.192,1.3);
    block(gateR-.163,wallX,wallZ-.161,wallZ+.192,1.3);
    if(k%8===7)yield;
  }
}

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const houses=[],bounds=[],batches=[];
  let job,off=false,focus=site,day,lastSeason,ax=Infinity,az=Infinity;
  const light={value:12};
  let growing=true,art,material;
  function plant(){
    for(const m of batches)m.geometry.setDrawRange(0,growing?m.geometry.index.count:m.geometry.userData.harvest);
  }
  function locate(){
    ax=focus.x;az=focus.z;
    const close=[];
    for(const b of houses){
      b.score=(b.x-ax)**2+(b.z-az)**2-(b.near?123:0);
      if(b.score<54**2)close.push(b);
    }
    close.sort((a,b)=>a.score-b.score);
    close.length=Math.min(limit,close.length);
    const [far,near]=batches;
    if(far.count+near.count===houses.length&&close.length===near.count&&close.every(h=>h.near))return;
    far.count=near.count=0;
    for(const h of houses){
      h.near=close.includes(h);
      const m=h.near?near:far;
      m.geometry.attributes.kpLot.setX(m.count,h.k);
      m.setMatrixAt(m.count,h.matrix);m.setColorAt(m.count++,h.colour);
    }
    for(const m of batches){
      m.visible=m.count>0;
      m.geometry.attributes.kpLot.needsUpdate=true;
      m.instanceMatrix.needsUpdate=true;
      if(m.instanceColor)m.instanceColor.needsUpdate=true;
      m.computeBoundingSphere();
    }
  }
  function watch(pos,read,hour,now=Date.now()){
    light.value=hour??globalThis.__game?.clockH?.()??12;
    focus=pos||site;
    const stamp=Math.floor((now+32400000)/86400000);
    if(read&&(read!==lastSeason||stamp!==day)){
      lastSeason=read;day=stamp;
      const k=read(now,38.4356,site.y)?.k;
      growing=k!=='bare'&&k!=='autumn';
      plant();
    }
    if(batches.length===2&&(focus.x-ax)**2+(focus.z-az)**2>9)locate();
  }
  function* build(tile){
    yield* placeHouses(T,site,plotHeight(-105,-97,tile),houses,bounds);
    art=yield* paint(T);
    material=new T.MeshLambertMaterial({map:art,side:T.DoubleSide,alphaTest:.33,vertexColors:true});
    windows(material,light);
    for(const close of [false,true]){
      const count=close?limit:houses.length;
      const geo=yield* template(T,close,count);
      const mesh=new T.InstancedMesh(geo,material,count);
      mesh.name=close?'KP Taechong courtyards':'KP Taechong houses';
      mesh.position.set(site.x,site.y,site.z);
      mesh.updateMatrix();mesh.matrixAutoUpdate=false;
      mesh.castShadow=mesh.receiveShadow=true;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.count=0;batches.push(mesh);
    }
    plant();locate();
    for(const mesh of batches)scene.add(mesh);
    collider?.addExtra(bounds);
  }
  const ready=terrain(-105,-97).then(data=>{
    if(off)return;
    job=build(data);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* viewer and direct tests */ }
  });
  return {ready,watch,dispose(){
    if(off)return;
    off=true;
    job?.return();
    if(batches.length===2)collider?.removeExtra(bounds);
    for(const mesh of batches){
      scene.remove(mesh);
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.dispose();mesh.geometry.dispose();
    }
    art?.dispose();material?.dispose();
    houses.length=batches.length=bounds.length=0;
    job=art=material=null;
  }};
}
