// Check the packed world under all seven booths. Keep the nearest lane
// walkable and make sure moving away releases both render and contact data.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../src/three-ns.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { streetSampler } from '../scripts/north/street-sampler.mjs';
import { kioskSites } from '../public/app-ext/north-world.js';
import { createScenery } from '../public/app-ext/north-kiosks.js';

const read=path=>readFileSync(new URL('../public/'+path,import.meta.url));
const manifest=JSON.parse(read('chunks/manifest.json'));
const savedFetch=globalThis.fetch,savedDoc=globalThis.document;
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
  const points=kioskSites.map(p=>[p.x,p.z]);
  const {collider,surfaceAt,coverAt,trees}=await streetSampler(world,manifest,points);
  const context={
    beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},fillRect(){},
    save(){},restore(){},translate(){},createLinearGradient(){return {addColorStop(){}};},
  };
  globalThis.document={createElement(){return {getContext(){return context;}};}};
  const scene=new T.Scene(),base=collider.extra.length;
  assert.equal(points.length,7);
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
    let tris=0,bytes=0,released=0;
    const material=scene.children[0].material;
    const {width,height}=material.map.image;
    bytes+=Math.ceil(width*height*4*4/3);
    for(const asset of [material,material.map])asset.addEventListener('dispose',()=>released++);
    for(const mesh of scene.children){
      assert.equal(mesh.material,material);
      const geo=mesh.geometry;
      geo.addEventListener('dispose',()=>released++);
      tris+=geo.index.count/3;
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
    }
    most=Math.max(most,tris);
    largest=Math.max(largest,bytes);
    stand.dispose();
    stand.dispose();
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    assert.equal(released,sites.length+2);
    assert.ok(!collider.push(at(0,1.19),.33,y+1));
  }
  assert.ok(most<20000 && largest<2000000);
}finally{
  globalThis.fetch=savedFetch;
  if(savedDoc===undefined)delete globalThis.document;
  else globalThis.document=savedDoc;
}
console.log('KP kiosks',kioskSites.length,'positions, max',most,'triangles,',largest,'geometry and texture bytes');
