// Check each booth, poster case, post box, map and bicycle lot in the packed world. Keep the nearest lane
// walkable and make sure moving away releases both render and contact data.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as T from '../src/three-ns.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { placeCivic } from '../src/civic-props.js';
import { streetSampler } from '../scripts/north/street-sampler.mjs';
import { createScenery as posters } from '../public/app-ext/north-posters.js';
import { createScenery as parking } from '../public/app-ext/north-cycle-parking.js';
import { createScenery as guide } from '../public/app-ext/north-koryo-map.js';
import { createScenery as mail } from '../public/app-ext/north-postboxes.js';
import { kioskSites, posterSites, cycleLots, postBoxes, museumPlan } from '../public/app-ext/north-world.js';
import { createScenery } from '../public/app-ext/north-kiosks.js';

const read=path=>readFileSync(new URL('../public/'+path,import.meta.url));
const manifest=JSON.parse(read('chunks/manifest.json'));
const savedFetch=globalThis.fetch,savedDoc=globalThis.document;
function measure(scene,painted=true){
  let tris=0,bytes=0,released=0;
  const material=scene.children[0].material;
  if(painted){
    const {width,height}=material.map.image;
    bytes+=Math.ceil(width*height*4*4/3);
    material.map.addEventListener('dispose',()=>released++);
  }else assert.equal(material.map,null);
  material.addEventListener('dispose',()=>released++);
  scene.traverse(mesh=>{
    if(!mesh.isMesh)return;
    if(mesh.isInstancedMesh){
      bytes+=mesh.instanceMatrix.array.byteLength+mesh.instanceColor.array.byteLength;
      mesh.addEventListener('dispose',()=>released++);
    }
    assert.equal(mesh.material,material);
    const geo=mesh.geometry;
    geo.addEventListener('dispose',()=>released++);
    tris+=geo.index.count/3*(mesh.isInstancedMesh?mesh.count:1);
    for(const buf of [geo.index,...Object.values(geo.attributes)])bytes+=buf.array.byteLength;
    const {position,normal,uv,color}=geo.attributes;
    for(const a of [normal,uv,color]){
      assert.equal(a.count,position.count);
      assert.ok(a.normalized);
    }
    assert.ok(position.array.every(Number.isFinite));
    const a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3();
    for(let i=0;i<geo.index.count;i+=3){
      const j=geo.index.getX(i);
      a.fromBufferAttribute(position,j);
      b.fromBufferAttribute(position,geo.index.getX(i+1)).sub(a);
      d.fromBufferAttribute(position,geo.index.getX(i+2)).sub(a);
      assert.ok(b.cross(d).normalize().dot(a.fromBufferAttribute(normal,j))>.98);
    }
  });
  return {tris,bytes,getReleased:()=>released};
}

let most=0,largest=0;
try{
  globalThis.fetch=async path=>{
    try{return new Response(path instanceof URL?readFileSync(path):read(path));}
    catch{return new Response(null,{status:404});}
  };
  const world=createKoreaStreamer({manifest,assetUrl:s=>s,scene:null});
  await world.readyP;
  assert.equal(world.north,null);
  await world.enableNorth();
  const points=[...kioskSites,...posterSites,...cycleLots,...postBoxes,...museumPlan].map(p=>[p.x,p.z]);
  const {collider,surfaceAt,heightAt,coverAt,trees,roadsOfChunk}=await streetSampler(world,manifest,points);
  const context={
    beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},fillRect(){},
    closePath(){},scale(){},ellipse(){},rect(){},clip(){},
    save(){},restore(){},translate(){},createLinearGradient(){return {addColorStop(){}};},
  };
  globalThis.document={createElement(){return {getContext(){return context;}};}};
  const scene=new T.Scene(),base=collider.extra.length;
  assert.equal(kioskSites.length,7);
  for(const p of kioskSites){
    const {x,z,angle,y}=p,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(a,b)=>({x:x+c*a-s*b,z:z+s*a+c*b});
    assert.ok(world.north.blocked(x,z));
    for(const u of [-1.95,0,1.95])for(const v of [-1.23,0,1.23]){
      const point=at(u,v);
      assert.ok(Math.abs(surfaceAt(point.x,point.z)-y)<.14);
      assert.notEqual(coverAt(point.x,point.z),3);
      assert.ok(!collider.push(point,.15,y+1));
    }
    for(const [a,b] of trees)assert.ok(Math.hypot(a-x,b-z)>2.6);
    const sites=kioskSites.filter(q=>Math.hypot(x-q.x,z-q.z)<696);
    assert.ok(sites.length<=2);
    const stand=createScenery({T,scene,collider,sites});
    assert.equal(scene.children.length,sites.length);
    assert.equal(collider.extra.length,base+sites.length);
    assert.ok(collider.push(at(0,1.19),.33,y+1));
    for(let i=-2;i<=2;i+=.25)assert.ok(!collider.push(at(i,2.2),.33,y+1));
    const {tris,bytes,getReleased}=measure(scene);
    most=Math.max(most,tris);
    largest=Math.max(largest,bytes);
    stand.dispose();
    stand.dispose();
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    assert.equal(getReleased(),sites.length+2);
    assert.ok(!collider.push(at(0,1.19),.33,y+1));
  }
  assert.ok(most<20000 && largest<2000000);
  console.log('KP kiosks',kioskSites.length,'positions, max',most,'triangles,',largest,'geometry and texture bytes');
  most=largest=0;
  // Stand on either side and test the entire width against the real paths,
  // other objects, bench positions, and the streamed street collision mesh.
  assert.equal(posterSites.length,12);
  assert.equal(posterSites.filter(p=>p.art<4).length,7);
  assert.equal(new Set(posterSites.map(p=>p.art)).size,8);
  const seats=JSON.parse(inflateRawSync(read('north/park-seats.bin')));
  for(const p of posterSites){
    const {x,z,angle,y}=p,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(a,b)=>({x:x+c*a-s*b,z:z+s*a+c*b});
    for(const [a,b] of seats)assert.ok(Math.hypot(a/100-x,b/100-z)>3.6);
    for(const [a,b] of trees)assert.ok(Math.hypot(a-x,b-z)>2.1);
    for(let i=-6;i<=6;i++)for(let j=-3;j<=3;j++){
      const q=at(i*.28,j*.16);
      assert.ok(Math.abs(surfaceAt(q.x,q.z)-y)<.07);
      assert.ok(collider.roadAt(q.x,q.z,Infinity)<-1e4);
      assert.ok(!world.north.blocked(q.x,q.z,.8));
      assert.ok(!collider.push(q,.26,y+.58));
    }
    const sites=posterSites.filter(q=>Math.hypot(x-q.x,z-q.z)<696);
    assert.ok(sites.length<=5 && sites.every(q=>(q.art<4)===(p.art<4)));
    const stand=posters({T,scene,collider,sites});
    await stand.ready;
    assert.equal(scene.children.length,1);
    assert.equal(collider.extra.length,base+sites.length);
    const mesh=scene.children[0],{geometry,material}=mesh;
    assert.equal(mesh.name,'KP street posters');
    assert.ok(geometry.boundingSphere.containsPoint(new T.Vector3(x-mesh.position.x,y+1.3,z-mesh.position.z)));
    for(const d of [-1,1]){
      assert.ok(collider.push(at(0,d*.3),.32,y+1));
      for(let j=-6;j<=6;j++)assert.ok(!collider.push(at(j*.27,d*1.2),.32,y+1));
    }
    const {tris,bytes,getReleased}=measure(scene);
    most=Math.max(most,tris);
    largest=Math.max(largest,bytes);
    assert.equal(material.map.image.width,512);
    assert.equal(material.map.image.height,512);
    stand.dispose();
    stand.dispose();
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    assert.ok(!collider.push(at(0,.3),.32,y+1));
  }
  assert.ok(most<=2500 && largest<1600000);
  assert.equal(museumPlan.length,1);
  for(const p of museumPlan){
    const {x,z,y,angle}=p,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    assert.ok(Math.abs(x-(126.571295-manifest.origin.lon)*manifest.origin.kx)<.001);
    assert.ok(Math.abs(z-(manifest.origin.lat-37.9906143)*manifest.origin.kz)<.001);
    // Check both feet across the steep verge and the approach from the path.
    for(const u of [-1.18,-.88,0,.88,1.18])for(const v of [-.342,0,.342]){
      const a=at(u,v);
      assert.ok(collider.roadAt(a.x,a.z,Infinity)<-1e4);
      const floor=surfaceAt(a.x,a.z);
      assert.ok(floor>y-.17 && floor<y+.17);
      assert.ok(!collider.push(a,.12,floor+1));
    }
    for(const [a,b] of trees)assert.ok(Math.hypot(a-x,b-z)>1.8);
    const q=at(0,3.55);
    assert.ok(collider.roadAt(q.x,q.z,Infinity)>y-.24);
    const plan=guide({T,scene,collider,sites:[p]});
    await plan.ready;
    const mesh=scene.getObjectByName('KP Koryo Museum plan');
    const {tris,bytes,getReleased}=measure(scene);
    assert.equal(scene.children.length,1);
    assert.ok(tris<=7600 && bytes<2000000);
    assert.equal(collider.extra.length,base+1);
    for(let i=-17;i<=17;i++){
      assert.ok(!collider.push(at(i/10,1.08),.34,y+.79));
      assert.ok(!collider.push(at(i/10,-1.04),.34,y+.79));
    }
    for(const u of [-1.1,0,1.1])assert.ok(collider.push(at(u,.52),.32,y+.79));
    mesh.updateMatrixWorld();
    const hit=(u,h)=>{
      const a=at(u,1);
      return new T.Raycaster(new T.Vector3(a.x,y+h,a.z),new T.Vector3(s,0,-c))
        .intersectObject(mesh)[0];
    };
    // A recessed panel in the foot and the complete painted rectangle.
    assert.ok(hit(0,.17).distance>hit(.92,.17).distance+.14);
    for(const u of [-.76,.76])for(const h of [.69,2.72]){
      const {uv}=hit(u,h);
      assert.ok(Math.abs(uv.x*512-(202+u*396/1.548))<.02);
      assert.ok(Math.abs(uv.y*544-(272+(h-1.704)*528/2.064))<.02);
    }
    for(let i=-4;i<=4;i++)assert.ok(hit(i*.25,3.024+.036*(i*.25/1.12)**4).distance<.36);
    console.log('Koryo Museum map',tris,'triangles,',bytes,'bytes');
    plan.dispose();
    plan.dispose();
    assert.equal(getReleased(),3);
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    assert.ok(!collider.push(at(0,.52),.32,y+.79));
  }
  assert.equal(postBoxes.length,4);
  assert.equal(postBoxes.filter(p=>p.museum).length,1);
  assert.equal(postBoxes.filter(p=>p.stand).length,2);
  for(const p of postBoxes){
    const {x,z,angle,y}=p,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    // The 172 m request and 250 m retention circles never overlap.
    for(const q of postBoxes)if(q!==p)assert.ok(Math.hypot(q.x-x,q.z-z)>500);
    for(const u of [-.29,0,.29])for(const v of [0,.2,.415]){
      const q=at(u,v);
      assert.ok(collider.roadAt(q.x,q.z,Infinity)<-1e4);
      assert.notEqual(coverAt(q.x,q.z),3);
      assert.ok(Math.abs(surfaceAt(q.x,q.z)+(p.museum ? .128 : 0)-y)<.023);
    }
    // Rebuild the short walls that appear only when the civic props
    // arrive. At Saesallim an apartment fence cuts across the old spot.
    const tx=Math.floor(x/500),tz=Math.floor(z/500);
    const coll=(collider.byChunk.get(tx+','+tz)||[]).filter(b=>
      b.x0<x+4 && b.x1>x-4 && b.z0<z+4 && b.z1>z-4);
    const props=placeCivic({coll,own:roadsOfChunk(tx,tz),H:heightAt});
    const walls=props.filter(q=>q.sc&&Math.hypot(q.x-x,q.z-z)<7).map(q=>q.sc);
    collider.addExtra(walls);
    if(p===postBoxes[1])assert.ok(collider.push(at(0,-.44),.08,y+.75));
    if(p.stand)for(const u of [-.31,0,.31])assert.ok(!collider.push(at(u,-.064),.05,y+.75));
    const current=base+walls.length;
    if(!p.stand && !p.museum)assert.ok(collider.push(at(0,0),.08,y+.75));
    assert.ok(!collider.push(at(0,.53),.31,y+.77));
    const box=mail({T,scene,collider,sites:[p]});
    await box.ready;
    const model=scene.getObjectByName('KP post boxes');
    const {tris,bytes,getReleased}=measure(scene,false);
    assert.equal(scene.children.length,1);
    assert.ok(tris<1100 && bytes<65000);
    assert.equal(collider.extra.length,current+1);
    assert.ok(collider.push(at(0,.53),.31,y+.77));
    // A letter can pass the .22 m slit. Either side of it is enamel.
    const probe=(u,h)=>{
      const q=at(u,.51);
      const ray=new T.Raycaster(new T.Vector3(q.x,y+h,q.z),
        new T.Vector3(s,0,-c));
      return .51-ray.intersectObject(model)[0].distance;
    };
    model.updateMatrixWorld();
    const slot=probe(0,1.406);
    assert.ok(Math.abs(slot-.352)<.001);
    for(const u of [-.16,.16])assert.ok(probe(u,1.406)>slot+.003);
    for(let i=-14;i<=14;i++)assert.ok(!collider.push(at(i/10,1.05),.33,y+.77));
    console.log('Pyongyang post box',tris,'triangles,',bytes,'bytes');
    box.dispose();
    box.dispose();
    assert.equal(getReleased(),2);
    assert.equal(collider.extra.length,current);
    collider.removeExtra(walls);
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    assert.ok(!collider.push(at(0,.53),.31,y+.77));
  }
  // Each wheel channel and the two aisles are in the same sloping
  // frame as the slab. Test the full footprint against the game terrain.
  assert.equal(cycleLots.length,2);
  assert.ok(Math.hypot(cycleLots[0].x-cycleLots[1].x,cycleLots[0].z-cycleLots[1].z)>696);
  for(const p of cycleLots){
    const {x,z,y,angle,dx,dz,covered}=p,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    const level=(u,v)=>y+u*dx+v*dz;
    const half=covered?21.11:2.935,deep=covered?4.545:2.145;
    for(let i=-48;i<=48;i++)for(let j=-12;j<=12;j++){
      const u=half*i/48,v=deep*j/12,q=at(u,v);
      const rise=level(u,v)+.036-surfaceAt(q.x,q.z);
      assert.ok(rise>.004 && rise<.096,'Parking floor '+[u,v,rise]);
      assert.notEqual(coverAt(q.x,q.z),3);
      assert.ok(collider.roadAt(q.x,q.z,Infinity)<-1e4);
      assert.ok(!collider.push(q,.35,level(u,v)+.5));
    }
    const lot=parking({T,scene,collider,sites:[p]});
    await lot.ready;
    const body=scene.getObjectByName('KP cycle parking'),bikes=scene.getObjectByName('KP parked bicycles');
    assert.equal(scene.children.length,1);
    assert.ok(bikes.isInstancedMesh && bikes.parent===body && body.children.length===1);
    assert.equal(bikes.count,covered?8:2);
    scene.updateMatrixWorld();
    for(let i=0;i<bikes.count;i++){
      const m=new T.Matrix4();
      bikes.getMatrixAt(i,m);
      const u=m.elements[12],v=m.elements[14];
      const q=at(u,v),pos=new T.Vector3(0,0,0).applyMatrix4(m).applyMatrix4(bikes.matrixWorld);
      assert.ok(Math.hypot(pos.x-q.x,pos.y-level(u,v),pos.z-q.z)<.001,'Unseated rack');
      assert.ok(collider.push(q,.3,pos.y+.62));
    }
    for(const offset of [-.78,0,.78]){
      for(let u=-half;u<half;u+=.11){
        const v=covered?offset:1.21+offset*.6;
        assert.ok(!collider.push(at(u,v),.35,level(u,v)+.6),'Long aisle '+[u,v]);
      }
      if(covered)for(let v=-6;v<=6;v+=.09){
        assert.ok(!collider.push(at(offset,v),.35,level(offset,v)+.6),'Cross aisle '+[offset,v]);
      }
    }
    const {tris,bytes,getReleased}=measure(scene,false);
    assert.ok(tris<20000 && bytes<400000);
    console.log('Rajin parking',3*bikes.count,'bicycles,',tris,'triangles,',bytes,'bytes');
    lot.dispose();
    lot.dispose();
    assert.equal(getReleased(),4);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
  }
  // Leave while building the case or painting a sheet. A later frame
  // resuming the job must not attach the previous district's displays.
  const work=globalThis.__koopWork;
  try{
    let task;
    globalThis.__koopWork={run(job){task=job;}};
    for(const steps of [0,1,11,24,45]){
      const plan=guide({T,scene,collider,sites:museumPlan});
      for(let i=0;i<steps;i++)assert.ok(!task.next().done);
      plan.dispose();
      assert.equal(task.next().done,true);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
    }
    for(const steps of [0,1,3,5]){
      const box=mail({T,scene,collider,sites:postBoxes.slice(0,1)});
      for(let i=0;i<steps;i++)assert.ok(!task.next().done);
      box.dispose();
      assert.equal(task.next().done,true);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
    }
    for(const steps of [0,1,6,10,12,15]){
      const lot=parking({T,scene,collider,sites:[cycleLots[0]]});
      for(let i=0;i<steps;i++)assert.ok(!task.next().done);
      lot.dispose();
      assert.equal(task.next().done,true);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
    }
    for(const steps of [0,1,2,4,5]){
      const stand=posters({T,scene,collider,sites:posterSites.slice(0,1)});
      for(let i=0;i<steps;i++)assert.ok(!task.next().done);
      stand.dispose();
      assert.equal(task.next().done,true);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
    }
  }finally{
    if(work===undefined)delete globalThis.__koopWork;
    else globalThis.__koopWork=work;
  }
}finally{
  globalThis.fetch=savedFetch;
  if(savedDoc===undefined)delete globalThis.document;
  else globalThis.document=savedDoc;
}
console.log('KP poster cases',posterSites.length,'positions, max',most,'triangles,',largest,'geometry and texture bytes');
