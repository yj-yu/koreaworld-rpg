// --study <folder> reuses existing camera survey tiles, in memory only.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { Document } from '@gltf-transform/core';
import { BFLAG_GLASS,BFLAG_ROOF_SHIFT,ROOF_PALETTE,rnd,procGlass } from '../src/chunk-format.js';
import { GLASS,WALL,WORKER_TABLES } from '../src/worker-tables.js';
import { windowBuildingSeed,windowUvOffset } from '../src/night-windows.js';
import { encodeMesh } from '../tools/pc/ue-mesh.mjs';
import { facadeColours,readFacade,CURTAIN,METAL } from '../tools/pc/world/facade-finish.mjs';
import { regionalBlocks,skylineMesh } from '../tools/pc/world/horizon-city.mjs';
import { tileGeometry } from '../tools/pc/world/tile-geometry.mjs';

const near=(x,y,eps=1e-6)=>assert.ok(Math.abs(x-y)<eps,`${x} != ${y}`);
const alpha=v=>Math.round(v*255)/255;
const ox=185000,oz=267000;
const lot=(i,k,flags=0)=>({k,h:32,flags,pts:[ox+i*31,oz,ox+i*31+26,oz,ox+i*31+26,oz+16,ox+i*31,oz+16]});
const raw=Array.from({length:38},(_,i)=>lot(i,i%8,((i%8+1)<<BFLAG_ROOF_SHIFT)|(i%5===0?BFLAG_GLASS:0)));
const original=structuredClone(raw);
const old=regionalBlocks(raw),rows=regionalBlocks(raw,{paint:true,extra:24});
assert.equal(old.length,8);
assert.equal(rows.length,32);
assert.deepEqual(rows.slice(0,8).map(({style,...block})=>block),old);
assert.deepEqual(original,raw);
assert.throws(()=>regionalBlocks(raw,{extra:25}));
const mesh=skylineMesh(rows,ox,oz,()=>42);
function encode(part) {
  const doc=new Document(),scene=doc.createScene();
  tileGeometry(doc,doc.createBuffer(),scene,[0,0,0],true)('horizon','wall',part);
  const node=scene.listChildren()[0];
  return encodeMesh(node,node.getMesh().listPrimitives()[0]);
}
const bytes=encode(mesh);
assert.equal(bytes.readUInt32LE(4),20*rows.length);
assert.equal(bytes.readUInt32LE(8),30*rows.length);
assert.ok(mesh.skylineColours instanceof Float32Array);
assert.equal(mesh.skylineColours.length,4*mesh.pos.length/3);
assert.throws(()=>encode({...mesh,skylineColours:new Float32Array(4)}),/Invalid skyline/);
const paint=new Set();
for(const [i,b] of rows.entries()) {
  const {cx:x,cz:z,h,kind:k}=b;
  const f=(a,b)=>rnd(Math.round(a),Math.round(b));
  const seed=f(z*5,x*2),glass=procGlass(raw[i].flags,k,h,seed);
  const office=k!==1 && k!==2 && (glass || k===3 || k===7);
  const offset=windowUvOffset(windowBuildingSeed(x,z),office);
  const floors=Math.round(h/(glass?3.8:WORKER_TABLES[17][3][k]));
  const rgb=glass?GLASS:WALL[k]??WALL[0];
  const tint=rgb[Math.floor(f(x*3,z*3)*rgb.length)].map((v,ch)=>
    Math.max(0,Math.min(1,v*(.93+.14*seed)+(ch-1)*(f(x*17,z*19)-.5)*-.04))**2.2);
  const roof=ROOF_PALETTE[i%8+1].map(v=>Math.min(1,v*(.93+f(x*7,z*7)*.14))**2.2);
  const finish=facadeColours({pos:[x,42,z],col:tint,detail:[0]},[Math.floor(offset/512),1],glass?'glass':'wall');
  const kind=readFacade(alpha(finish[3]));
  assert.ok(kind);
  if(glass) assert.deepEqual(kind,{kind:CURTAIN,skin:METAL});
  paint.add(kind.kind);
  for(let j=0;j<20;j++) {
    const a=(i*20+j)*56+16,top=j>=16;
    const shade=top?1:.9+.1*Math.abs(bytes.readFloatLE(a+16));
    const tag=bytes.readFloatLE(a+32),face=bytes.readFloatLE(a+36);
    assert.equal(face,top?-1:1);
    assert.equal(tag,top?0:Math.floor(offset/512));
    if(!top && j%2===0) near(bytes.readFloatLE(a+28),floors);
    for(let channel=0;channel<3;channel++) near(bytes.readFloatLE(a+40+channel*4),(top?roof:finish)[channel]*shade);
    assert.equal(bytes.readFloatLE(a+52),top?1:finish[3]);
  }
}
assert.ok(paint.size>=4);

// All corners and the centre are level. A narrow dip in a wall's
// midpoint previously exposed the underside. It is not a DEM corner
// under the wall, so a four-corner or endpoint-only repair cannot work.
const pos=[],idx=[];
for(const z of [0,20,30,100]) for(const x of [0,50,100])
  pos.push(x+ox,x===50 && (z===20 || z===30)?30:42,z+oz);
for(let i=0;i<3;i++) for(let j=0;j<2;j++) {
  const a=3*i+j;
  idx.push(a,a+3,a+4,a,a+4,a+1);
}
const ground={pos:Float32Array.from(pos),idx:Uint32Array.from(idx)};
const copy=structuredClone(ground);
const slab={cx:ox+50,cz:oz+50,w:50,d:50,yaw:0,h:48,r:100,g:130,b:170,kind:1};
const only=skylineMesh([slab],ox,oz,()=>42);
const fixed=skylineMesh([slab],ox,oz,()=>42,[ground]);
assert.deepEqual(ground,copy);
const heights=m=>m.pos.filter((_,i)=>i%3===1);
near(Math.min(...heights(only)),40.5);
near(Math.min(...heights(fixed)),28.5);
near(Math.max(...heights(fixed)),90);
assert.deepEqual(fixed.idx,only.idx);
assert.deepEqual(fixed.norm,only.norm);
for(let i=0;i<fixed.pos.length;i++) if(i%3!==1) assert.equal(fixed.pos[i],only.pos[i]);
assert.deepEqual(encode(fixed),encode(skylineMesh([slab],ox,oz,()=>42,[ground])));
console.log('[PASS] Real regional flags, world paint, classes, floor tags, roofs, density and exact slope intersections');

const {values:{study}}=parseArgs({options:{study:{type:'string'}}});

if(study) {
  const {horizonRing}=await import('../tools/pc/world/horizon-ring.mjs');
  const {horizonRadius}=await import('../tools/pc/world/horizon-worker.mjs');
  const {bundle,surfaces}=await import('../tools/pc/world/region.mjs');
  const names=JSON.parse(readFileSync(join(study,'cameras.json')));
  function parts(input) {
    const rows=[];
    for(let k=16;k<input.length;k+=8+input.readUInt32LE(k+4)) {
      const kind=surfaces[input.readUInt32LE(k)];
      const bytes=input.subarray(k+8,k+8+input.readUInt32LE(k+4));
      const v=bytes.readUInt32LE(4),n=bytes.readUInt32LE(8);
      const p=new Float32Array(bytes.buffer,bytes.byteOffset+16,14*v);
      const idx=new Uint32Array(bytes.buffer,bytes.byteOffset+16+56*v,n);
      rows.push({kind,bytes,p,idx});
    }
    assert.equal(rows.length,input.readUInt32LE(12));
    assert.equal(rows.at(-1).kind,'wall');
    return rows;
  }
  // Independent readback in engine centimetres. Sample each rendered
  // wall every metre, including where it crosses either terrain join.
  function groundOf(list) {
    const bins=new Map();
    for(const {kind,p,idx} of list) if(kind==='terrain') for(let i=0;i<idx.length;i+=3) {
      const a=idx[i]*14,b=idx[i+1]*14,c=idx[i+2]*14;
      const x=p[a+1],z=-p[a];
      if(Math.max(Math.abs(x-50000),Math.abs(z-50000))<135000) continue;
      const u=p[b+1],v=-p[b],m=p[c+1],n=-p[c];
      const l=Math.min(x,u,m),r=Math.max(x,u,m),t=Math.min(z,v,n),s=Math.max(z,v,n);
      if(l>(horizonRadius+2)*1e5 || r<-(horizonRadius+1)*1e5 ||
         t>(horizonRadius+2)*1e5 || s<-(horizonRadius+1)*1e5) continue;
      for(let a0=Math.floor(l/1e4);a0<Math.ceil(r/1e4);a0++) for(let b0=Math.floor(t/1e4);b0<Math.ceil(s/1e4);b0++) {
        const bin=a0*900+b0;
        if(!bins.has(bin)) bins.set(bin,[]);
        bins.get(bin).push([x,z,u-x,v-z,m-x,n-z,p[a+2],p[b+2],p[c+2]]);
      }
    }
    return (x,z)=>{
      const bin=Math.floor(x/1e4)*900+Math.floor(z/1e4);
      for(const [a,b,u,v,m,n,h,s,t] of bins.get(bin)??[]) {
        const det=u*n-v*m;
        if(!det) continue;
        const r=((x-a)*n-(z-b)*m)/det,w=((z-b)*u-(x-a)*v)/det;
        if(r>=-1e-7 && w>=-1e-7 && r+w<=1+1e-7) return h+(s-h)*r+(t-h)*w;
      }
      assert.fail('Missing rendered terrain at '+x+','+z);
    };
  }
  const footprint=(p,i)=>[0,2,4,6].flatMap(j=>[p[i+14*j],p[i+14*j+1]]).join(',');
  function gaps(p,height) {
    let exposed=0,max=-Infinity;
    for(let i=0;i<p.length;i+=280) {
      let space=-Infinity;
      for(let k=i;k<i+224;k+=56) {
        const x=p[k+1],z=-p[k],sx=p[k+29]-x,sz=-p[k+28]-z;
        const steps=Math.ceil(Math.hypot(sx,sz)/100);
        for(let j=0;j<=steps;j++)
          space=Math.max(space,p[k+16]-height(x+sx*j/steps,z+sz*j/steps));
      }
      if(space>1) exposed++;
      max=Math.max(max,space);
    }
    return {exposed,max};
  }
  for(const name of ['gwangan','haeundae','hyeopjae','daereungwon','jejuharbor']) {
    const {tile,geometry}=names[name];
    assert.match(tile,/^-?\d+_-?\d+$/);
    const input=readFileSync(join(study,tile+'.kwr'));
    assert.equal(createHash('sha256').update(input).digest('hex'),geometry);
    const [tx,tz]=tile.split('_').map(Number),old=parts(input);
    // Undo just the appended outer terrain and skyline in memory. A
    // clean recomputation must give back all other sections byte for byte.
    const local=old.slice(0,-1),first=local.findIndex(v=>v.kind==='terrain');
    const src=local[first].bytes,start=16+56*src.readUInt32LE(4);
    const terrain=Buffer.concat([src.subarray(0,16+56*10201),src.subarray(start,start+4*60000)]);
    terrain.writeUInt32LE(10201,4);terrain.writeUInt32LE(60000,8);
    local[first]={kind:'terrain',bytes:terrain};
    const {packed,buildings}=await horizonRing(bundle(tx,tz,local),tx,tz,horizonRadius);
    const fresh=parts(packed),p=fresh.at(-1).p,prev=old.at(-1).p;
    assert.equal(fresh.length,old.length);
    assert.equal(p.length,buildings*280);
    assert.equal(fresh.at(-1).idx.length,buildings*30);
    for(let i=0;i<local.length;i++) assert.ok(old[i].bytes.equals(fresh[i].bytes),name+' section '+i);
    const lots=new Map();
    for(let i=0;i<prev.length;i+=280) lots.set(footprint(prev,i),prev[i+2]);
    for(let i=0;i<p.length;i+=280) {
      const key=footprint(p,i);
      if(lots.has(key)) { near(lots.get(key),p[i+2],.01);lots.delete(key); }
      for(let k=i;k<i+224;k+=14) assert.ok(readFacade(alpha(p[k+13])));
    }
    assert.equal(lots.size,0,'Missing original skyline footprint');
    const height=groundOf(fresh),before=gaps(prev,height),after=gaps(p,height);
    assert.equal(after.exposed,0,name+' wall below terrain');
    assert.ok(after.max<=-149,name+' footing did not extend below terrain');
    assert.ok(buildings-prev.length/280<=16*4*24);
    console.log(name,{before:prev.length/280,buildings,oldGaps:before.exposed,newGaps:after.exposed});
  }
  console.log('[PASS] Whole survey re-bake, original roofs, terrain bytes and wall contact');
}
