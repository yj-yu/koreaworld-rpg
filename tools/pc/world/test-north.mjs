// Manual check of northern districts, including a live KWR1 consumed by
// the engine's reader. The longer --all pass traverses the entire atlas.
import assert from 'node:assert/strict';
import { readFileSync,writeFileSync,mkdtempSync,rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { decoder } from '../../../public/app-ext/pyongyang.js';
import { unpackDetail } from '../../../public/app-ext/north-world.js';
import { openLandmarks } from './north.mjs';
import { locate } from './terrain.mjs';
import { buildRegion,surfaces } from './region.mjs';
import { encodeFrame } from './protocol.mjs';
import { districtCode } from './district-tags.mjs';
import { compile } from '../../../scripts/lib/cxx.mjs';
import { firstSite } from './site-surfaces.mjs';

const data=name=>inflateRawSync(readFileSync(new URL('../../../public/north/'+name+'.bin',import.meta.url)));
const atlas=JSON.parse(data('atlas'));
const sites=atlas.sites.map(p=>({...p,...locate(p.lat,p.lon)}));
const byKey=new Map(sites.map(p=>[p.key,p]));
assert.equal(sites.length,byKey.size);
assert.throws(()=>openLandmarks([{...sites[0],pack:'../invalid'}]));
const all=process.argv.includes('--all');
const near=byKey.get('hamhungCorner');
const source=openLandmarks(sites);
const wanted=all ? sites : sites.filter(p=>p.pack==='hamhung-quarter' || !atlas.detailPlanes?.[p.key]);
const tiles=new Map(wanted.map(p=>[p.tile.join('_'),p.tile]));
let high=0,low=0,maxM=0;
const seen=new Set(),reference=new Map();
for (const [key,[tx,tz]] of tiles) {
  for (const close of [false,true]) {
    for (const item of source.buildings(tx,tz,close)) {
      const p=byKey.get(item.key);
      assert.equal(p.tile.join('_'),key);
      const {part,pack,level}=item;
      assert.equal(level,close?'near':'far');
      const n=part.idx.length;
      assert.ok(n>0 && n%3===0 && part.pos.length===3*n && part.uv.length===2*n);
      if (close) {
        assert.ok(!seen.has(p.key));seen.add(p.key);high+=n;
        if (p.tile.join('_')===near.tile.join('_')) reference.set(p.key,part);
      } else low+=n;
      // Recreate the web model's world transform without using the tile
      // converter or its quantised intermediate arrays.
      const original=decoder(THREE,Uint8Array.from(data(pack)).buffer);
      const spec=original.directory.get(p.key);
      const extra=close && spec.detail;
      if (extra) assert.equal(extra.hash,atlas.detailPlanes[p.key]);
      const stream=extra?new DataView(unpackDetail(data('detail/'+extra.hash)).buffer):undefined;
      const expected=original.geo(extra?[0,extra.count]:spec[level],extra?extra.shine:spec[level+'Shine'],stream);
      assert.equal(n,expected.attributes.position.count);
      const mesh=new THREE.Mesh(expected);
      mesh.position.set(p.x,p.y,p.z);
      mesh.rotation.y=-p.angle*Math.PI/180;
      mesh.updateMatrixWorld();
      const v=new THREE.Vector3(),normal=new THREE.Vector3();
      const matrix=new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
      for (let i=0;i<n;i++) {
        v.fromBufferAttribute(expected.attributes.position,i).applyMatrix4(mesh.matrixWorld);
        const d=Math.hypot(v.x-part.pos[3*i]-tx*1000,v.y-part.pos[3*i+1],v.z-part.pos[3*i+2]-tz*1000);
        maxM=Math.max(maxM,d);
        normal.fromBufferAttribute(expected.attributes.normal,i).applyNormalMatrix(matrix);
        const e=Math.hypot(normal.x-part.norm[3*i],normal.y-part.norm[3*i+1],normal.z-part.norm[3*i+2]);
        if (!(e<1e-5 && d<.00025 && part.idx[i]===i)) throw Error('Incorrect transform for '+p.key);
      }
      assert.deepEqual(part.col,expected.attributes.color.array);
      assert.deepEqual(part.uv,expected.attributes.uv.array);
      expected.dispose();mesh.material.dispose();
    }
  }
}
assert.ok(high>low && low>0);
for (const p of wanted) assert.ok(seen.has(p.key));
console.log('[PASS] Source geometry, placements and colours',{sites:seen.size,tiles:tiles.size,high,low,maxMm:maxM*1000});

const folder=mkdtempSync(join(tmpdir(),'koop-districts-'));
try {
  const {tile}=near;
  const name=join(folder,tile.join('_'));
  const packet=await buildRegion(...tile,folder);
  const bytes=readFileSync(name+'.kwr'),meta=JSON.parse(readFileSync(name+'.json'));
  assert.equal(bytes.length,packet.bytes);
  const entries=meta.districts.filter(p=>p.pack==='hamhung-quarter');
  assert.equal(entries.length,3);
  assert.equal(meta.districts.length,packet.districts);
  const localSites=meta.localSites??[],remaining=new Set(reference.keys());
  let at=16,model=0,local=0,maxCm=0;
  for(let i=0;i<bytes.readUInt32LE(12);i++) {
    const kind=surfaces[bytes.readUInt32LE(at)],size=bytes.readUInt32LE(at+4);
    const base=at+8;
    at=base+size;
    if (kind!=='prop') continue;
    const count=bytes.readUInt32LE(base+4),indices=bytes.readUInt32LE(base+8);
    assert.equal(bytes.toString('ascii',base,base+4),'KWM1');
    assert.equal(bytes.readUInt32LE(base+12),14);
    assert.ok(count>=3 && indices>0 && indices%3===0);
    assert.equal(size,16+count*56+indices*4);
    // Both northern buildings and local street fittings are prop sections.
    // District paint uses a negative UV1.x. Check each local section against
    // its own manifest, including indexed meshes such as Hamhung's drains.
    if (bytes.readFloatLE(base+16+32)>=firstSite) {
      const site=localSites[local++];
      assert.ok(site,'Unlisted local site');
      assert.equal(indices,site.triangles*3,site.key);
      for(let j=0;j<count;j++) {
        const k=base+16+j*56;
        const a=bytes.readFloatLE(k+32),b=bytes.readFloatLE(k+36);
        if (!(Number.isInteger(a) && a>=firstSite && a<firstSite+32 && b>=0 && b<=100))
          throw Error('Unexpected local site tag at '+site.key+' '+j);
      }
      for(let j=0;j<indices;j++) {
        if (bytes.readUInt32LE(base+16+count*56+j*4)>=count)
          throw Error('Unexpected local site index at '+site.key+' '+j);
      }
      continue;
    }
    const site=meta.districts[model++];
    assert.ok(site && remaining.delete(site.key),'Missing or repeated district');
    const part=reference.get(site.key);
    assert.equal(indices,count,site.key);
    assert.equal(count,site.triangles*3);
    assert.equal(count,part.idx.length);
    const code=districtCode(site.key),split=site.shine??count;
    assert.ok(split>=0 && split<=count && split%3===0);
    for(let j=0;j<count;j++) {
      const k=base+16+j*56;
      const a=bytes.readFloatLE(k+32),b=bytes.readFloatLE(k+36);
      if (a!==-1-(code>>>12) || b!==(j<split?1:-1)*(1+(code&4095)))
        throw Error('Unexpected district tag or reflective range at '+site.key+' '+j);
      const d=Math.hypot(bytes.readFloatLE(k)+part.pos[j*3+2]*100,
        bytes.readFloatLE(k+4)-part.pos[j*3]*100,bytes.readFloatLE(k+8)-part.pos[j*3+1]*100);
      maxCm=Math.max(maxCm,d);
      if (!(d<.01 && bytes.readFloatLE(k+24)===part.uv[j*2] &&
          bytes.readFloatLE(k+28)===part.uv[j*2+1])) throw Error('Unexpected position or UV');
    }
  }
  assert.equal(at,bytes.length);
  assert.equal(local,localSites.length);
  assert.equal(remaining.size,0);
  assert.equal(model,reference.size);
  const position=[near.x-tile[0]*1000,near.y,near.z-tile[1]*1000];
  const frame=encodeFrame({world:'seoulworld-rpg',schema:1,tile,axes:['east','up','south'],units:'m',
    frame:1,actors:[],sky:{hour:15},player:{mode:'walk',position,yaw:.7,model:'kr-worker_0',scale:1},
    camera:{position,quaternion:[0,0,0,1],aspect:16/9,verticalFov:60}},123,1);
  writeFileSync(name+'.kwf',frame);
  const cpp=fileURLToPath(new URL('../../../apps/unreal/BuildTools/world.cpp',import.meta.url));
  const bin=join(folder,'reader');
  const flags=process.argv.includes('--sanitize')
    ? ['-O1','-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']:['-O3'];
  compile(['-std=c++17','-Wall','-Wextra','-Werror',...flags,cpp,'-o',bin],{stdio:'inherit'});
  execFileSync(bin,[name+'.kwf',name+'.kwr'],{stdio:'inherit'});
  console.log('[PASS] Hamhung district and Unreal coordinates',{model,local,maxMm:maxCm*10});
  if (process.argv.includes('--visit')) {
    const visit=await buildRegion(...tile,folder,true);
    const ring=JSON.parse(readFileSync(name+'.json')).districts;
    const inView=sites.filter(p=>p.tile.every((v,i)=>Math.abs(v-tile[i])<=1));
    assert.equal(visit.districts,inView.length);
    assert.equal(ring.length,inView.length);
    assert.deepEqual(new Set(ring.map(p=>p.key)),new Set(inView.map(p=>p.key)));
    for (const p of ring) {
      assert.equal(p.level,p.tile.join('_')===tile.join('_')?'near':'far');
      assert.ok(visit.inputs.includes('public/north/'+p.pack+'.bin'));
    }
    for (const path of ['public/north/atlas.bin','public/app-ext/pyongyang.js',
        'public/app-ext/north-world.js','tools/pc/world/north.mjs']) assert.ok(visit.inputs.includes(path),path);
    const details=visit.inputs.filter(f=>f.startsWith('public/north/detail/'));
    assert.ok(details.length>0 && details.length<=model);
    console.log('[PASS] Independent source changes tracked for',ring.length,'landmarks,',details.length,'close-ups');
  }
} finally { rmSync(folder,{recursive:true,force:true}); }
