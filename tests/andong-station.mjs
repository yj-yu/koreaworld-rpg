// node tests/andong-station.mjs [detailed.json offline.json]
// Walk from the street to both doors and under the live viaduct.
import assert from 'node:assert/strict';
import {existsSync,readFileSync as read} from 'node:fs';
import * as THREE from 'three';
import {NodeIO} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {sampleTri} from '../src/streamer.js';
import {approach} from './lib/landmark-walk.mjs';
import {checkCameras} from './lib/door-camera.mjs';
import {settleArrival,canLeave} from '../src/arrival.js';
import {terracePads} from '../src/korea-stream.js';
import {sha256Hex,verifyGlbBuffer,parseGlbBuffer} from '../scripts/lib/glb-watermark.mjs';
import {createRailCore} from '../public/journey/rail-core.js';
import {RAIL_DATA} from '../public/journey/rail-data.js';
import {stationPads} from '../scripts/lib/andong/station-site.mjs';

const json=path=>JSON.parse(read(path,'utf8'));
const id='station-city-andong',file='models/heroes/'+id+'.glb';
const reg=json('data/asset-watermark-registry.json').assets.find(e=>e.path===file);
const raw=read('public/'+file);
assert.equal(reg.sha256,sha256Hex(raw));
assert.ok(verifyGlbBuffer(raw,{blind:true}).passed);
assert.ok(raw.length<=156360+500000&&reg.tris<=4310+6000);
const {json:model}=parseGlbBuffer(raw);
assert.equal(model.nodes.length,1);
assert.equal(model.meshes[0].primitives.length,1);
const {detailWithin,standardCount,everyDevice}=model.nodes[0].extras;
assert.ok(everyDevice&&detailWithin>=240&&standardCount/3<4800&&standardCount<reg.tris*3);
const mat=model.materials[0];
assert.ok(mat.emissiveTexture&&mat.pbrMetallicRoughness.metallicRoughnessTexture);

// A fine glyph can survive Blender but collapse after quantization.
// Read back the shipped index and normals, including the detailed suffix.
const doc=await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(raw);
const [mesh]=doc.getRoot().listMeshes(),[part]=mesh.listPrimitives();
const pos=part.getAttribute('POSITION'),normal=part.getAttribute('NORMAL'),idx=part.getIndices();
const a=new THREE.Vector3(),b=a.clone(),d=a.clone(),front=a.clone();
for(let i=0;i<idx.getCount();i+=3){
  const v=idx.getScalar(i);
  a.fromArray(pos.getElement(v,[]));
  b.fromArray(pos.getElement(idx.getScalar(i+1),[])).sub(a);
  d.fromArray(pos.getElement(idx.getScalar(i+2),[])).sub(a);
  front.fromArray(normal.getElement(v,[]));
  assert.ok(b.cross(d).dot(front)>0,'collapsed or reversed triangle '+i/3);
}

const [tx,tz]=[149,110],n=105,x0=tx*1000-20,z0=tz*1000-20;
const app=await approach(id,x0,z0,n,n);
const {world,coll,load,walk,probe,citizen,ray,floor,lm,e}=app;
const pads=json('public/data/korea-atlas.json').cfg.pads.filter(p=>p[0]===tx&&p[1]===tz);
assert.deepEqual(pads,stationPads());
const files=process.argv.slice(2);

function graded(dry){
  const H=new Float32Array(n*n),cover=new Uint8Array(n*n),missing=new Uint8Array(n*n).fill(+dry);
  const base=dry?109:87;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const x=i*10+x0-149760,z=j*10+z0-110050;
    H[i+j*n]=base+(dry?-.033*x-.014*z:-.052*x-.008*z);
  }
  const file=files[+dry];
  if(file){
    const capture=json(file);
    assert.equal(capture.id,id);
    for(const [x,z,y,c] of capture.points){
      const i=(x-x0)/10,j=(z-z0)/10;
      if(i<0||i>=n||j<0||j>=n)continue;
      H[i+j*n]=y;cover[i+j*n]=c;
    }
  }
  const before=H.slice(),q=pads[0][2];
  terracePads(tx,tz,H,cover,missing,pads);
  // Original 21.6 m road and tile boundary must not be terraced.
  for(let i=0;i<H.length;i++)if(i%n>=78||i<3*n)assert.equal(H[i],before[i]);
  return {y:before[q]+3.94,grid:Float32Array.from(H,h=>Math.round(h*10))};
}

const c=Math.cos(.0455),s=Math.sin(.0455);
const Q=(x,z)=>[1.8+c*x+s*z,c*z-s*x];
const door=[-16,5],posts=[-23,-9,-2,12],F=-3.78;
const {origin:o}=json('public/chunks/manifest.json');
const xy=(lat,lon)=>[(lon-o.lon)*o.kx,(o.lat-lat)*o.kz];
const journey=createRailCore(RAIL_DATA,xy,{}),station=name=>journey.stations.find(s=>s.name===name);
const andong=station('안동'),start=station('청량리');
assert.ok(andong.lines.some(l=>l.id==='ktx-jungang'));
const portal=world(...Q(19.68,door[0]));
assert.equal(journey.trip(start.x,start.z,...portal).to,'안동');
assert.equal(journey.trip(...portal,start.x,start.z).from,'안동');
assert.ok(journey.stamp(...portal,3).stamped.some(s=>s.name==='안동'));
assert.ok(!journey.stamp(andong.x,andong.z,4).stamped.length);

for(const dry of [true,false]){
  const {y,grid}=graded(dry),stats=load(grid,y);
  for(const [x,z] of [[andong.x,andong.z],...door.map(z=>world(...Q(19.66,z)))]){
    const p=new THREE.Vector3(x,0,z);
    settleArrival(coll,p,floor);
    assert.ok(Math.hypot(p.x-x,p.z-z)<.01&&canLeave(coll,p,floor),'blocked exit');
  }
  for(const x of [-13.2,0,13.2]){
    const [a,b]=world(...Q(x,41.6));
    assert.ok(coll.push({x:a,z:b},.32,floor(a,b)+.5),'pier missing');
  }
  for(const [x,z] of [[-12.57,21.25],[12.8,22.56]]){
    const [a,b]=world(...Q(x,z));
    assert.ok(coll.push({x:a,z:b},.32,floor(a,b)+.5),'regional pier missing');
  }
  for(const run of [false,true]){
    const trip=(a,b)=>{walk(a,b,run,run?20:30);walk(b,a,run,run?20:30);};
    const at=(x,z,h=null)=>[...Q(x,z),h];
    for(const z of door){
      for(const dz of [-1.09,0,1.09]){
        trip(at(31,z+dz),at(19.65,z+dz,F));
        citizen(...Q(19.68,z+dz));
        for(const low of [true,false]){
          for(const x of [19.64,20.32,21.48,22.32,22.49,25])probe(...Q(x,z+dz),low);
          const [a,b]=Q(19.68,z+dz),gap=ray(a,F+1.54,b,-c,0,s,low);
          assert.ok(gap>.52&&gap<.72,'door leaf '+gap);
        }
      }
    }
    trip(at(20.13,-24,F),at(20.13,17.1,F));
    trip(at(20.13,17.1,F),at(20.13,29));
    for(const z of [24.8,28,36.6])trip(at(29,z),at(-24,z));
    // The regional renderer already draws two supports in the path at
    // z=21.8. Walk around them on the open side of the street.
    trip(at(29,21.8),at(16,24.8));
    trip(at(16,24.8),at(-16,24.8));
    trip(at(-16,24.8),at(-24,21.8));
  }
  for(const z of [24.8,28,36.6])for(let x=-20;x<=20;x+=1){
    const [a,b]=Q(x,z);
    citizen(a,b);
    const h=floor(...world(a,b))-e.y;
    for(const low of [true,false]){
      const d=ray(a,h+.1,b,0,1,0,low);
      assert.ok(d>4.25&&(Math.abs(x)>17.8||d<7.4),'viaduct clearance '+[x,z,d]);
    }
  }
  assert.ok(stats.gap<.035&&stats.clear>3,JSON.stringify(stats));
  console.log(id,dry?'fallback':'detailed',y.toFixed(2),stats);
}
lm.dispose();
const camera=(x,z)=>[...Q(x,z),c,-s,F];
await checkCameras({[id]:{
  doors:door.map(z=>camera(19,z)),posts:posts.map(z=>camera(21.4,z)),
  distance:1.25,open:{roof:[.88]},
}});

// Load the station's actual elevated railway tile through the shipped
// renderer. Coarse ground and low graphics are different switches.
async function checkRail(dry,low){
  const {y,grid}=graded(dry),H=Float32Array.from(grid,h=>h/10);
  const cover=new Uint8Array(H.length);
  const heightAt=(x,z)=>sampleTri(H,n,n,x0,z0,10,x,z,cover)??y;
  const ink=new Proxy({},{get:()=>()=>{},set:()=>true});
  globalThis.window=globalThis;
  globalThis.document={baseURI:new URL('../public/',import.meta.url).href,createElement:()=>({getContext:()=>ink})};
  globalThis.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),0);
  globalThis.cancelAnimationFrame=clearTimeout;
  globalThis.fetch=async url=>{
    const path=new URL(url,document.baseURI);
    if(!path.href.startsWith(document.baseURI)||!existsSync(path))return new Response('',{status:404});
    return new Response(read(path));
  };
  globalThis.__game={env:{tod:'noon'},mobile:{lowSpecActive:low},hour:12,weekday:3};
  const {createRailways}=await import('../public/props-ext/railways.js');
  const rw=createRailways({THREE},new THREE.Scene(),heightAt);
  try{
    const [cx,cz]=world(...Q(0,0));
    for(let k=0;k<250;k++){
      rw.update(cx+21,cz);
      if(rw.slabAt(...world(...Q(8.25,10)))&&rw.trains?.runs?.length)break;
      await new Promise(res=>setTimeout(res,8));
    }
    assert.ok(rw.trains?.runs?.length,'station rail tile missing');
    for(const x of [-8.25,8.25])for(const z of [-55,10,36,88]){
      const [top,roof]=rw.slabAt(...world(...Q(x,z)))||[];
      assert.ok(roof>top+3.7&&top-y>=6.46&&roof-y<12.7,'platform and canopy '+[x,z,top,roof,y]);
    }
    const piers=rw.piersNear(cx,cz,55);
    for(const [a,b] of [[-12.57,21.25],[12.8,22.56]]){
      const [x,z]=world(...Q(a,b));
      assert.ok(piers.some(p=>Math.hypot(p[0]-x,p[1]-z)<.12),'unexpected pier location');
    }
    const lines=new Set();
    let closest=Infinity,count=0;
    for(const [x,z,h] of rw.decks(cx-22,cz-75,cx+22,cz+110)){
      const u=c*(x-cx)-s*(z-cz),v=c*(z-cz)+s*(x-cx);
      if(v< -66||v>100||Math.abs(u)>19)continue;
      const line=u< -8?0:u<0?1:u<8?2:3;
      if(v>18&&v<40)lines.add(line);
      // 6.6 m messenger wire at centre, 3.26 m wide train body.
      for(const d of [-1.63,0,1.63]){
        const hit=ray(x-e.x+c*d,h-y+.1,z-e.z-s*d,0,1,0,low)+.1;
        closest=Math.min(closest,hit-(d===0?6.6:4.6));
      }
      count++;
    }
    assert.equal(lines.size,4);
    assert.ok(count>240&&closest>.22&&Number.isFinite(closest),'wire margin '+closest);
    console.log('Andong rail',dry?'coarse':'detail',low?'low':'normal',count,closest.toFixed(3));
  }finally{rw.dispose();}
}
for(const dry of [false,true])for(const low of [true,false])await checkRail(dry,low);
