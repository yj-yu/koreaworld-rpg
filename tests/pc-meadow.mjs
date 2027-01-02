// node tests/pc-meadow.mjs --sanitize --visit
// The native reader can run without Unreal or a public web build.
import assert from 'node:assert/strict';
import { execFileSync,spawnSync } from 'node:child_process';
import { mkdtempSync,readdirSync,readFileSync,rmSync,statSync,utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { crc32 } from 'node:zlib';
import * as THREE from 'three';
import { createMeadow } from '../public/app-ext/meadow.js';
import {SMALL_PARKS} from '../public/props/small-parks-data.js';
import { meadowFiles,meadowSample } from '../tools/pc/world/meadow.mjs';

const folder=mkdtempSync(join(tmpdir(),'koop-meadow-'));
const sanitize=process.argv.includes('--sanitize');
const reader=sanitize || process.argv.includes('--native')?join(folder,'read'):null;
const epoch=b=>crc32(b.subarray(16),crc32(b.subarray(0,12)))||1;
const path=h=>join(folder,'Meadow_'+h.readUInt32LE(12)+'.kme');
const files=()=>readdirSync(folder).filter(p=>p.endsWith('.kme')).sort();
const packet=(x,y,z,inside=false,snow=0)=>{
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000);
  return {tile:[tx,tz],camera:{position:[x-tx*1000,y,z-tz*1000]},player:{inside},sky:{snow}};
};
const xyz=({tile,camera:{position:p}})=>[tile[0]*1000+p[0],p[1],tile[1]*1000+p[2]];
function compile() {
  if(!reader) return;
  const flags=sanitize?['-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']:[];
  const source=`
#include "KoopMeadow.h"
#include <iostream>
#include <vector>
int main()
{
    using namespace KoopMeadow;
    std::vector<Byte> Buffer(2*HeaderBytes+Limit*RecordBytes+1);
    std::cin.read(reinterpret_cast<char*>(Buffer.data()),Buffer.size());
    const auto N=std::cin.gcount();
    Header H;
    View V;
    if (N<=HeaderBytes || !H.Open(Buffer.data(),HeaderBytes) ||
        !V.Open(H,Buffer.data()+HeaderBytes,N-HeaderBytes)) return 1;
    if (V.At(H.Count).Valid()) return 2;
    for (U32 I=0;I<H.Count;++I)
        for (U32 J=0;J<9;++J)
        {
            const auto Q=V.At(I).At(J/3,J%3);
            const float Values[]={float(Q.X),float(Q.Y),float(Q.Z),Q.R,Q.G,Q.B};
            std::cout.write(reinterpret_cast<const char*>(Values),sizeof(Values));
        }
    if (V.Open(H,nullptr,H.Bytes()) || V.Records || V.Info.Valid() ||
        H.Open(Buffer.data(),HeaderBytes-1) || H.Valid()) return 3;
    return 0;
}`;
  const inc=fileURLToPath(new URL('../apps/unreal/Source/KOOPWorld/Public',import.meta.url));
  execFileSync(process.env.CXX||'c++',['-std=c++17','-O1','-Wall','-Wextra','-Werror',
    ...flags,'-I',inc,'-x','c++','-','-o',reader],{input:source,stdio:['pipe','inherit','inherit']});
}
function reject(header,data) {
  const r=spawnSync(reader,[],{input:Buffer.concat([header,data]),stdio:['pipe','pipe','inherit']});
  assert.equal(r.status,1);
  assert.equal(r.stdout.byteLength,0);
}
function corrupt(bytes) {
  if(!reader) return;
  const hdr=bytes.subarray(0,16);
  reject(hdr,bytes.subarray(0,-1));
  reject(hdr,Buffer.concat([bytes,Buffer.from([0])]));
  const old=Buffer.from(hdr);
  old.writeInt32LE(0,4);
  reject(old,bytes);
  const changed=Buffer.from(bytes);changed[21]^=1;
  reject(hdr,changed);
  for(const mutate of [
    b=>b.writeInt32LE(-1000001,0),b=>b.writeUInt32LE(0,8),
    b=>b.writeUInt32LE(6913,8),b=>b.writeInt16LE(30001,18),
    b=>b.writeFloatLE(NaN,20),b=>b.writeFloatLE(Infinity,20),b=>b.writeFloatLE(5100,20),
    b=>b.writeUInt16LE(0,24),b=>b.writeUInt8(250,26),b=>b.writeUInt8(100,b.length-1)
  ]) {
    const raw=Buffer.from(bytes);
    mutate(raw);
    raw.writeUInt32LE(epoch(raw),12);
    reject(raw.subarray(0,16),raw);
  }
}

// Compare every corner and colour against the actual source at the same
// large world coordinate. Ordinary single-precision absolute vertices would
// quantize 11 mm blades to zero width near the southern coastline.
function verify(header,input,ground) {
  const [x,y,z]=xyz(input),cx=Math.round(x),cz=Math.round(z);
  const scene=new THREE.Scene(),camera={position:{x,y,z}};
  class Precise extends THREE.BufferAttribute {
    constructor(a,n) {super(new Float64Array(a.length),n);}
  }
  const ref=createMeadow({...THREE,BufferAttribute:Precise},camera,{scene,
    coverAt:ground.coverAt,heightAt:ground.heightAt,coll:ground.collider});
  try {
    ref.update(true);
    const mesh=scene.children[0],geo=mesh.geometry;
    if(!mesh.visible) {assert.equal(header,undefined);return;}
    assert.equal(header.length,16);
    const data=readFileSync(path(header)),count=header.readUInt32LE(8),length=9*count;
    assert.deepEqual(data.subarray(0,16),header);
    assert.equal(data.readInt32LE(0),cx);
    assert.equal(data.readInt32LE(4),cz);
    assert.equal(data.readUInt32LE(12),epoch(data));
    assert.equal(data.length,16+count*20);
    assert.ok(count>0 && count<=6912 && !(count%12));
    assert.equal(geo.drawRange.count,length);
    const native=reader?execFileSync(reader,[],{input:Buffer.concat([header,data]),maxBuffer:2*1024*1024}):null;
    if(native) assert.equal(native.length,length*24);
    const pos=geo.attributes.position.array,col=geo.attributes.color.array;
    for(let k=0;k<length;k++) {
      const i=16+Math.floor(k/9)*20,v=i+8+Math.floor(k%9/3)*4;
      const u=data.readInt8(v)/11500,w=data.readInt8(v+1)/11500,tip=k%3===2;
      const h=data[v+2]/2200,g=data[v+3]/800,side=k%3?1:-1;
      const expected=[data.readInt16LE(i)/5000+(tip?4*w:side*u),
        data.readFloatLE(i+4)+(tip?h:0),data.readInt16LE(i+2)/5000+(tip?-4*u:side*w),
        ...tip?[g*.68,g,g*.27]:k%3?[.034,.06,.017]:[.025,.043,.012]];
      for(let channel=0;channel<6;channel++) {
        const q=3*k+channel%3;
        const target=channel<3?pos[q]-[cx,0,cz][channel]:col[q];
        if(native) assert.ok(Math.abs(native.readFloatLE(24*k+4*channel)-expected[channel])<.00013);
        assert.ok(Math.abs(expected[channel]-target)<(channel<3?.00037:.00063));
      }
    }
    return data;
  } finally {ref.dispose();}
}

// Decode independently from the original rows in decimetres. Do not
// use the production index to predict which cells should be excluded.
function expectedPark(input,land) {
  const [x,,z]=xyz(input),hubs=[];
  for(const [a,b,,,f,ring] of SMALL_PARKS) if(ring?.length)
    for(let i=0;i<f.length;i+=4) if(f[i]<2) {
      const u=a+f[i+1]/10,v=b+f[i+2]/10;
      if(Math.hypot(x-u,z-v)<16) hubs.push([u,v]);
    }
  assert(hubs.length);
  return {...land,coverAt:(a,b)=>hubs.some(([u,v])=>Math.hypot(u-a,v-b)<5.75)?0:land.coverAt(a,b)};
}

async function verifyPark(input,ground,views) {
  const header=await views.frame(input);
  const data=verify(header,input,expectedPark(input,ground));
  assert(data && header.readUInt32LE(8)<6912);
  assert.deepEqual(meadowSample(input,ground),data);
  return header.readUInt32LE(8);
}

try {
  compile();
  const high=packet(-20000.25,22,458999.6),[x,y,z]=xyz(high);
  const land={heightAt:(a,b)=>20+.018*(a-x)+.035*(b-z),coverAt:()=>5,collider:{kindAt:()=>0}};
  let time=0,reads=0;
  const local=meadowFiles(folder,{...land,coverAt:(a,b)=>{reads++;return land.coverAt(a,b);}},()=>time);
  const first=await local.frame(high);
  assert.equal(first.readUInt32LE(8),6912);
  const full=verify(first,high,land);
  corrupt(full);
  const visits=reads;
  utimesSync(path(first),100,100);
  assert.equal(await local.frame(high),first);
  assert.equal(reads,visits);
  time=1600;
  assert.deepEqual(await local.frame(high),first);
  assert.ok(reads>visits);
  assert.equal(statSync(path(first)).mtimeMs,100000);
  const step=await local.frame(packet(x+1,y,z)),next=await local.frame(packet(x+2,y,z));
  assert.deepEqual(files(),[step,next].map(h=>'Meadow_'+h.readUInt32LE(12)+'.kme').sort());
  assert.ok(!readdirSync(folder).some(p=>p.endsWith('.partial')));
  assert.equal(await local.frame(packet(x+2,y,z,true)),undefined);
  assert.deepEqual(files(),[]);
  assert.equal(await local.frame(packet(x,29,z)),undefined);
  assert.equal(await local.frame(packet(x,y,z,false,.081)),undefined);
  assert.equal(await local.frame({...high,scene:{}}),undefined);
  assert.equal(await local.frame({...high,room:{}}),undefined);
  assert.deepEqual(await local.frame(high),first);
  local.dispose();
  assert.equal(await local.frame(high),undefined);
  assert.deepEqual(files(),[]);
  console.log('[PASS] Original 62,208 vertices, sub-mm fit, cache, refresh, snow, altitude, interiors and two generations');

  const mix={coverAt:(a,b)=>a<x-2?3:b<z?5:2,
    heightAt:(a,b)=>20+(b<z+1?0:1)+.01*(a-x),collider:{kindAt:a=>a>x+3?2:a<x-1?1:0}};
  const game={coverAt:mix.coverAt,st:{},env:{},weather:{},streamer:{
    collider:mix.collider,terrainHeightAt:mix.heightAt,groundReady:()=>true}};
  const evaluate=(fn,arg)=>runInNewContext('('+fn.toString()+')(arg)',{__game:game,arg});
  const live=meadowFiles(folder,{evaluate});
  const mixed=await live.frame(high);
  assert.ok(mixed.readUInt32LE(8)<6912);
  verify(mixed,high,mix);
  for(const [owner,field,value] of [[game.env,'cutaway',true],[game.st,'metro',{}],
    [game.weather,'snowCover',.1],[game.streamer,'groundReady',()=>false]]) {
    live.clear();
    const old=owner[field];owner[field]=value;
    assert.equal(await live.frame(high),undefined);
    owner[field]=old;
  }
  live.dispose();
  const flat={heightAt:()=>3,coverAt:()=>5,collider:{kindAt:()=>0}};
  const parks=meadowFiles(folder,flat);
  const park=packet(207278.25,4.7,224603.15);
  assert.equal(await verifyPark(park,flat,parks),2016);
  for(const u of [207997,208001]) await verifyPark(packet(u,4.7,223335),flat,parks);
  assert.equal(await verifyPark(park,flat,parks),2016);
  parks.dispose();
  assert.deepEqual(files(),[]);
  console.log('[PASS] Source park disks, half-cell reach, tile edge, departure and revisit');

  const deferred=[];
  const late=meadowFiles(folder,{evaluate:(fn,arg)=>new Promise(done=>deferred.push(()=>done(evaluate(fn,arg))))});
  const previous=late.frame(high),moving=late.frame(packet(x+1,y,z)),last=late.frame(packet(x+2,y,z));
  assert.equal(deferred.length,1);
  assert.equal(await previous,undefined);
  assert.equal(await moving,undefined);
  deferred.shift()();
  await new Promise(done=>setImmediate(done));
  assert.equal(deferred.length,1);
  assert.deepEqual(files(),[]);
  deferred.shift()();
  verify(await last,packet(x+2,y,z),mix);
  const left=late.frame(high);
  late.dispose();
  deferred.shift()();
  assert.equal(await left,undefined);
  await new Promise(done=>setImmediate(done));
  assert.deepEqual(files(),[]);
  console.log('[PASS] Isolated page sampling, mixed grass, sidewalks, steep edge, cancellation and late results');

  if(process.argv.includes('--visit')) {
    const {openGround}=await import('../tools/pc/world/ground.mjs');
    const {places}=await import('../tools/pc/world/visits.mjs');
    const ground=await openGround(),views=meadowFiles(folder,ground);
    try {
      for(const key of ['seoul','jeju']) {
        const [tx,tz]=places.find(p=>p.key===key).site.tile;
        const ox=tx*1000,oz=tz*1000;
        await ground.load(ox+501,oz+501);
        let found=false;
        for(let i=510;i<980 && !found;i+=7) for(let j=510;j<980;j+=7) {
          const X=ox+i+.25,Z=oz+j+.25;
          if(![2,5].includes(ground.coverAt(X,Z)) || ground.collider.kindAt(X,Z)) continue;
          const input=packet(X,ground.heightAt(X,Z)+1.7,Z);
          const header=await views.frame(input);
          if(!header) continue;
          const bytes=verify(header,input,ground);
          console.log(key,{tufts:header.readUInt32LE(8),bytes:bytes.length});
          found=true;break;
        }
        assert.ok(found,key);
      }
      const x=207473,z=224685;
      await ground.load(x,z);
      const input=packet(x,ground.heightAt(x,z)+1.7,z);
      const count=await verifyPark(input,ground,views);
      console.log('Ulsan park',{tufts:count});
    } finally {views.dispose();ground.close();}
  }
  if(reader) console.log('[PASS] Portable MEA1 decoder, invalid lengths, epochs, widths, colour and elevation');
} finally {rmSync(folder,{recursive:true,force:true});}
