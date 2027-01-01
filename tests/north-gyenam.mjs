// Read the shipped northern tile, including the slope beneath the
// playground. The bridge and the waterside path must meet on foot.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../src/three-ns.js';
import {createKoreaStreamer} from '../src/korea-stream.js';
import {streetSampler} from '../scripts/north/street-sampler.mjs';
import {gyenam} from '../public/app-ext/north-world.js';
import {createScenery} from '../public/app-ext/north-gyenam.js';

const read=p=>readFileSync(p instanceof URL?p:new URL('../public/'+p,import.meta.url));
const manifest=JSON.parse(read('chunks/manifest.json'));
const saved=globalThis.fetch;
const {x,z,angle}=gyenam,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
const point=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
try{
  globalThis.fetch=async path=>{
    try{return new Response(read(path));}
    catch{return new Response(null,{status:404});}
  };
  const world=createKoreaStreamer({manifest,assetUrl:p=>p,scene:null});
  await world.readyP;
  const name='계남리 물가놀이터';
  assert.equal(world.north,null);
  const list=world.places.length;
  await world.enableNorth();
  assert.equal(world.places.length,list);
  assert.ok(!world.places.some(p=>p.name===name));
  const pin=world.north.places.find(p=>p.name===name);
  assert.equal(pin.countryCode,'KP');
  assert.equal(pin.en,'Gyenam-ri Riverside Playground');
  assert.ok(Math.hypot(pin.x-x,pin.z-z)<.01);
  const [px,pz,yaw]=world.north.view(name,x,z);
  const [ax,az]=point(-33.96,16);
  assert.ok(Math.hypot(px-ax,pz-az)<.01);
  assert.ok(Math.abs(yaw+143.23*Math.PI/180)<.001);

  const {collider,surfaceAt,heightAt,coverAt,trees}=await streetSampler(world,manifest,[[x,z]]);
  const lake=world.getLakeData(-120,-67);
  const tri=lake.idx.length/3;
  assert.ok(tri>0);
  const bridge=surfaceAt(px,pz);
  assert.ok(bridge-heightAt(px,pz)>1.2);
  assert.ok(!collider.push({x:px,z:pz},.42,bridge+.1));
  for(let v=4;v<=24;v+=.25){
    const h=surfaceAt(...point(-35.51,v));
    assert.ok(h>179.84&&h<182.3);
    assert.ok(Math.abs(h-surfaceAt(...point(-35.51,v+.25)))<.12);
  }
  const scene=new T.Scene(),initial=collider.extra.length;
  const create=()=>createScenery({T,scene,collider,sites:[gyenam]});
  const display=create();
  await display.ready;
  assert.equal(scene.children.length,1);
  const mesh=scene.getObjectByName('KP Gyenam bank'),geo=mesh.geometry;
  const {position,normal}=geo.attributes;
  const ridge=mesh.position.y+geo.boundingBox.max.y;
  assert.ok(ridge>187&&ridge<191);
  assert.ok(position.array.every(Number.isFinite));
  const a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3();
  for(let i=0;i<geo.index.count;i+=3){
    const j=geo.index.getX(i);
    a.fromBufferAttribute(position,j);
    b.fromBufferAttribute(position,geo.index.getX(i+1)).sub(a);
    d.fromBufferAttribute(position,geo.index.getX(i+2)).sub(a);
    assert.ok(b.cross(d).dot(a.fromBufferAttribute(normal,j))>1e-8,'folded face '+i);
  }
  // No exposed wedges of ground in front of the sloping stone wall.
  // The opposite bank stays near v=18.6, halfway between grid points.
  let wet=0;
  for(let u=-31.5;u<=31.5;u+=.5){
    const level=179.66+.004*u;
    for(let v=8.6;v<=16.6;v+=.5)assert.ok(heightAt(...point(u,v))<level,'water '+[u,v]);
    assert.ok(heightAt(...point(u,20.1))>level);
    const floor=display.surface.floor;
    for(const v of [4.6,5.65,6.72]){
      const [x,z]=point(u,v),h=floor(x,z);
      wet+=coverAt(x,z)===3?1:0;
      assert.ok(h>=surfaceAt(x,z)-.02&&h<182);
      assert.ok(!collider.push({x,z},.335,h+.3));
      assert.ok(Math.abs(h-floor(...point(u+.2,v)))<.04);
    }
    assert.equal(floor(...point(u,8.1)),undefined);
  }
  assert.ok(wet>0);
  const entry=point(-32.47,5.31),road=point(-32.49,5.31);
  assert.ok(Math.abs(display.surface.floor(...entry)-surfaceAt(...road))<.28);
  for(const [u,v] of [[0,7.46],[6,-.65],[-25,.76],[-9.23+.873,-.37],[-1.42,2.05]]){
    const [x,z]=point(u,v);
    assert.ok(collider.push({x,z},.22,display.surface.floor(x,z)+.49),'contact '+[u,v]);
  }
  for(const [a,b] of trees){
    assert.ok(Math.abs((a-x)*c+(b-z)*s)>31.5||Math.abs((b-z)*c-(a-x)*s-1)>8.5);
  }
  const full=geo.index.count;
  display.watch(()=>({k:'bare'}));
  assert.ok(geo.drawRange.count<full&&geo.drawRange.count>full*.82&&geo.drawRange.count%3===0);
  display.watch(()=>({k:'summer'}));
  assert.equal(geo.drawRange.count,full);
  const pixels=mesh.material.map.image.data.byteLength;
  const bytes=Object.values(geo.attributes).reduce((n,a)=>n+a.array.byteLength,geo.index.array.byteLength)
    +Math.ceil(pixels*4/3)+lake.pos.byteLength+lake.idx.byteLength;
  assert.ok(full/3+tri<=20000&&bytes<2000000);
  let removed=0;
  for(const asset of [geo,mesh.material,mesh.material.map])asset.addEventListener('dispose',()=>removed++);
  display.dispose();
  display.dispose();
  assert.equal(display.surface.floor(x,z),undefined);
  assert.equal(removed,3);
  assert.equal(collider.extra.length,initial);
  const work=globalThis.__koopWork;
  try{
    let task;
    globalThis.__koopWork={run(job){task=job;}};
    for(const count of [0,3,11,19]){
      const partial=create();
      for(let i=0;i<count;i++)assert.ok(!task.next().done);
      partial.dispose();
      assert.ok(task.next().done);
      assert.equal(collider.extra.length,initial);
      assert.equal(scene.children.length,0);
    }
  }finally{
    if(work===undefined)delete globalThis.__koopWork;
    else globalThis.__koopWork=work;
  }
  console.log('[PASS] Gyenam',full/3,'park triangles,',tri,'water triangles in tile,',bytes,'bytes, bridge, path, seasons and release');
}finally{
  globalThis.fetch=saved;
}
