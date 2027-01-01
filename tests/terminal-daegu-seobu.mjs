// node tests/terminal-daegu-seobu.mjs [detailed.json offline.json]
// Passage and turning apron on both game terrain sources. The optional local
// samples are processed game coordinates and are not needed in CI.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { terracePads } from '../src/korea-stream.js';
import { sampleTri } from '../src/streamer.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';

const id='terminal-daegu-seobu';
const files=process.argv.slice(2), read=p=>JSON.parse(readFileSync(p));
assert.ok(!files.length||files.length===2);
const n=15, x0=139330, z0=191850;
const nav=await approach(id,x0,z0,n,n);
const { e,site,world,coll,load,walk,probe,citizen,ray,floor }=nav;
const length=Math.hypot(.442,.897), a=.442/length, b=.897/length;
const local=(u,v)=>[a*u-b*v,b*u+a*v];
const point=(u,v)=>{const [x,z]=world(...local(u,v));return {x,z};};
const pads=read('public/data/korea-atlas.json').cfg.pads.filter(
  ([tx,tz,k])=>tx===139&&tz===191&&k===94*105+42);
assert.equal(pads.length,1);
assert.equal(pads[0][3].length,16);
assert.equal(site.ry,0);
assert.equal(site.yOff,0);
const glb=readFileSync('public/'+site.glb);
const doc=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
const parts=doc.meshes.flatMap(m=>m.primitives);
assert.equal(parts.length,1);
const {standardCount,everyDevice,detailWithin}=doc.nodes.find(n=>n.mesh!=null).extras;
assert.ok(everyDevice&&detailWithin>=140&&standardCount<=2039*3);
assert.ok(doc.accessors[parts[0].indices].count<=10141*3&&glb.length<651904);
assert.ok(doc.materials[0].emissiveTexture&&doc.materials[0].pbrMetallicRoughness.metallicRoughnessTexture);

function terrain(i) {
  const H=new Float32Array(105*105),C=new Uint8Array(H.length);
  const idx=(x,z)=>(x-138980)/10+105*((z-190980)/10);
  const samples=files.length?new Map(read(files[i]).points.map(p=>[p[0]+','+p[1],p])):null;
  for(let k=0;k<n*n;k++) {
    const u=k%n, v=k/n|0, x=x0+10*u, z=z0+10*v;
    const row=samples?.get(x+','+z);
    if(samples)assert.ok(row);
    // Keep opposite gradients in the portable fallback to expose a lost pad.
    H[idx(x,z)]=row?.[2]??(i?59.9+.1*(u-7):50.3-.2*(u-7)-.3*(v-7));
    C[idx(x,z)]=row?.[3]??0;
  }
  terracePads(139,191,H,C,new Uint8Array(H.length),pads);
  const values=Array.from({length:n*n},(_,k)=>10*H[idx(x0+10*(k%n),z0+10*(k/n|0))]);
  const y=sampleTri(Float32Array.from(values,k=>k/10),n,n,x0,z0,10,e.x,e.z,new Uint8Array(n*n));
  const stats=load(values,y);
  for(const [run,hz] of [[false,20],[true,20],[true,60]]) {
    for(const u of [-4.5,-3.4,-2.3]) {
      for(const [p,q] of [[18.5,-11.63],[-11.63,18.5]]) {
        walk(local(u,p),[...local(u,q),q<0?.14:null],run,hz);
      }
    }
    // Move behind every supporting column and across the row of waiting seats.
    for(const v of [-8.74,-10.5])for(const d of [-1,1])
      walk(local(-1-11*d,v),[...local(-1+11*d,v),.14],run,hz);
    for(const u of [-11.94,-8.2,-3.4,1.4,6.2,10.15])
      walk(local(u,-10.31),[...local(u,-16.1),null],run,hz);
  }
  for(const u of [-4.5,-3.4,-2.3]) {
    for(const v of [-11.5,-9.2,-6.42,-6.29,-6,-1.3,5.9,8.3,13.5,14.1,14.29,15.36,16.25,17.1,17.5,17.68,17.98]) {
      const xy=local(u,v);
      citizen(...xy);
      for(const low of [false,true])probe(...xy,low);
    }
  }
  // Test the dot tile and closed mouth of the sloped sill. The textured top
  // can stand barely above the walk plane, never over a missing side face.
  for(let i=1;i<64;i++) {
    const u=-6.57+i*6.34/64;
    const p=world(...local(u,17.699)), lip=floor(...p)-nav.heightAt(...p);
    assert.ok(lip>.005&&lip<.009,'walk across toe '+[u,lip]);
  }
  for(const u of [-3.72,-3.4,-3.08]) {
    const p=world(...local(u,17.699));
    const lip=floor(...p)-nav.heightAt(...p);
    assert.ok(lip>.005&&lip<.009,'approach landing '+[u,lip]);
    const [dx,dz]=local(0,-1);
    const [ox,oz]=local(u,17.83);
    for(const low of [true,false]) {
      const hit=ray(ox,-.048,oz,dx,0,dz,low);
      assert.ok(Math.abs(hit-.13)<.008,'missing ramp return '+[u,hit]);
    }
  }
  assert.ok(stats.clear>2.34&&stats.gap<.027,'surface '+JSON.stringify(stats));
  for(const u of [-10.6,-5.8,-1,3.8,8.6]) {
    assert.ok(coll.push(point(u,-11.9),.28,y+.58),'support '+u);
    for(const v of [-12.47,-13.88]) {
      const {x,z}=point(u,v);
      assert.ok(Math.abs(floor(x,z)-y-.14)<.002);
    }
  }
  for(const [u,v] of [[-5.72,14.1],[0,14.1],[-5.7,-6.28],[0,-6.28],[2,2.6],[2.3,8.1],[16.4,7.3],[27.6,7.3]])
    assert.ok(coll.push(point(u,v),.29,y+.55),'walked into '+[u,v]);
  // A 2.6 m envelope across the yard stays outside every raised tooth.
  for(let u=-34;u<=45;u+=.5) {
    const p=point(u,-17.2);
    assert.ok(!coll.push(p,1.3,y+1.2),'coach lane '+u);
    assert.equal(floor(p.x,p.z),nav.heightAt(p.x,p.z));
  }
  console.log(id,'anchor',y.toFixed(3),stats);
}

function passageCamera() {
  let count=0, gap=Infinity;
  for(const [u,v] of [...[-11.33,-7.9,-7,-6.31,-5.8,1.26,7.6,13.74,14.22,15.86,17.21].map(v=>[-3.4,v]),[-.5,-7.9]]) {
    const [x,z]=local(u,v),p=world(x,z);
    const head=new Vector3(p[0],floor(...p)+1.6,p[1]);
    for(const pitch of [.09,.35,.86])for(const dir of [-1,1]) {
      const [dx,dz]=local(0,dir*Math.cos(pitch));
      const eye=head.clone().addScaledVector(new Vector3(dx,Math.sin(pitch),dz),7);
      createWalkCamera(coll)(eye,head,1/30);
      const arm=head.distanceTo(eye);
      const d=eye.sub(head).normalize();
      for(const low of [false,true]) {
        const margin=ray(x,head.y-e.y,z,d.x,d.y,d.z,low)-arm;
        if (u===-.5&&pitch===.09&&dir===-1) assert.ok(arm<4.5,'post behind the frame');
        assert.ok(arm>.4&&margin>.08,'boom through the roof '+[v,pitch,dir,arm,margin]);
        gap=Math.min(gap,margin);count++;
      }
    }
  }
  console.log(id,count,'hall and roof checks, minimum gap',gap.toFixed(3));
}

for(const i of [1,0,1])terrain(i);
passageCamera();
const front=(u,v,d,h)=>[...local(u,v),...local(0,d),h];
await checkCameras({[id]:{
  doors:[front(-5.72,14.2,1,.14),front(-.62,14.2,1,.14),front(1.4,-6.4,-1,.14)],
  posts:[-10.6,-5.8,-1,3.8,8.6].map(u=>front(u,-11.9,1,.14)),
  distance:2
}});
