// Compare the source landmark controller with offline Unreal positions.
// --country covers every fitted asset. --art also regenerates detail.
// --atlas PATH checks an already cooked Unreal folder without writing it.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync,mkdirSync,readFileSync as read,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as THREE from 'three';
import { make,SINK,PSINK } from '../public/props/landmark-ground.js';
import { encodeTerrainTile } from '../src/chunk-format.js';
import { decodeSurfaceTile,sampleTri } from '../src/streamer.js';
import { approachHeight } from '../src/landmarks/ground-reference.js';
import { readModel } from '../tools/pc/gltf.mjs';
import { meshCache } from '../tools/pc/mesh-cache.mjs';
import { encodeMesh } from '../tools/pc/ue-mesh.mjs';
import { landmarkFits,fitsLandmark } from '../tools/pc/world/landmark-fit.mjs';
import { locations } from '../tools/pc/world/landmarks.mjs';
import { openMap } from '../tools/pc/world/terrain.mjs';
import { furnitureDetail } from '../tools/pc/world/furniture-art.mjs';
import { heritageDetail } from '../tools/pc/world/heritage-art.mjs';
import { packSeason } from '../tools/pc/world/canopy.mjs';

const args=process.argv.slice(2),all=args.includes('--country'),art=args.includes('--art');
const pack=args.includes('--atlas') ? args[args.indexOf('--atlas')+1] : null;
const atlas=pack && JSON.parse(read(join(pack,'World.json')));
const pub=new URL('../public/',import.meta.url),bytes=id=>read(new URL(id+'.glb',pub));
const sha=b=>createHash('sha256').update(b).digest('hex');
const byId=id=>locations.find(o=>o.row.id===id);
const street=byId('jeonju-hanok-street'),home=byId('palace-kr-hanok-jeonju-1');
const selected=all ? locations.filter(p=>fitsLandmark(p.site)) :
  [home,street,byId('palace-kr-hanok-hahoe-2'),byId('palace-kr-hwaseong-haenggung')];
const G=make(THREE),prior=globalThis.fetch,grids=new Map();
const forbidden=()=>assert.fail('An unrelated site requested a model or terrain');
assert.deepEqual(await landmarkFits([byId('yeosu-jinnamgwan')],forbidden,forbidden),new Map());
await assert.rejects(landmarkFits([home,home],forbidden,forbidden),/Shared fitted landmark/);

// Change a neighbour only, leaving the GLB, pivot and central DEM intact.
// No terrain or source model in the checkout is modified.
function synthetic(change,abort=false) {
  return async ()=>({
    mesh(tx,tz) {
      const x=tx*1000,z=tz*1000;
      return {pos:[x,44,z,x+1000,44,z,x,44,z+1000,x+1000,44,z+1000],idx:[0,1,2,2,1,3]};
    },
    ground(tx,tz) {
      const extra=tx===15 && tz===193;
      if (abort && extra) throw Error('Interrupted surface');
      const heights=new Float32Array(105*105).fill(44+(extra?change:0));
      return encodeTerrainTile({tx,tz,heights,cover:new Uint8Array(heights.length)});
    },
    restore() {},
  });
}
const pair=[street,home],name=street.row.asset;
const first=await landmarkFits(pair,bytes,synthetic(0));
await assert.rejects(landmarkFits(pair,bytes,synthetic(2,true)),/Interrupted surface/);
const edit=await landmarkFits(pair,bytes,synthetic(2)),retry=await landmarkFits(pair,bytes,synthetic(0));
assert.equal(first.get(home.row.asset).hash,edit.get(home.row.asset).hash);
assert.equal(first.get(name).hash,retry.get(name).hash);
assert.notEqual(first.get(name).hash,edit.get(name).hash);
const wrong=await readModel(bytes(home.row.asset),home.row.asset);
assert.throws(()=>first.get(name).apply(wrong),/Changed fitted topology/);
const fitted=async (fit,id)=>{
  const doc=await readModel(bytes(id),id);
  fit.apply(doc);
  return doc;
};
function encoded(doc) {
  const result=[];
  doc.getRoot().listScenes()[0].traverse(node=>{
    for(const p of node.getMesh()?.listPrimitives()??[]) result.push(encodeMesh(node,p,true,null,true));
  });
  return result;
}
{
  const raw=encoded(await fitted(first.get(name),name)),changed=encoded(await fitted(edit.get(name),name));
  assert.deepEqual(raw,encoded(await fitted(retry.get(name),name)));
  let moved=0,unchanged=0;
  for (const [k,p] of raw.entries()) for (let i=0;i<p.readUInt32LE(4);i++) {
    const dz=changed[k].readFloatLE(24+56*i)-p.readFloatLE(24+56*i);
    if (Math.abs(dz)<.001) unchanged++;
    else {assert(Math.abs(dz-200)<.01);moved++;}
  }
  assert(moved && unchanged);
  const tmp=mkdtempSync(join(tmpdir(),'pc fit ')),out=join(tmp,'cook'),folder=join(out,'Unreal');
  try {
    mkdirSync(join(folder,'Meshes'),{recursive:true});
    const entry={sha256:sha(bytes(name)),groundHash:first.get(name).hash};
    const parts=raw.map((data,i)=>{
      const part={name:'SM_test_'+i,hash:sha(data)};
      writeFileSync(join(folder,'Meshes',part.name+'.kwm'),data);
      return part;
    });
    const variants=['base','detail'].map(tier=>({tier,sourceHash:entry.sha256,groundHash:entry.groundHash,parts}));
    writeFileSync(join(folder,'World.json'),JSON.stringify({groups:[{id:name,category:'prop',variants}]}));
    meshCache(out).finish();
    const cache=meshCache(out);
    for (const {tier} of variants) {
      assert.deepEqual(cache.get(name,tier,entry).parts,parts);
      assert.equal(cache.get(name,tier,{...entry,groundHash:edit.get(name).hash}),undefined);
      assert.equal(cache.get(name,tier,{sha256:entry.sha256}),undefined);
      assert.equal(meshCache(out,{force:true}).get(name,tier,entry),undefined);
    }
  } finally {rmSync(tmp,{recursive:true,force:true});}
}
console.log('[PASS] Cross-tile ground edits, unrelated buildings, interrupted cooks, model and detail cache');

const fits=await landmarkFits(selected,bytes,async ()=>{
  const map=await openMap();
  return {...map,async ground(tx,tz) {
    const raw=await map.ground(tx,tz);
    grids.set(tx+','+tz,decodeSurfaceTile(raw));
    return raw;
  }};
});
assert.equal(globalThis.fetch,prior);
const H=(x,z)=>{
  const g=grids.get(Math.floor(x/1000)+','+Math.floor(z/1000));
  assert(g,'Original source needs a missing tile');
  return sampleTri(g.heights,g.n,g.n,g.x0,g.z0,g.cell,x,z,g.cover);
};
const totals={vertices:0,houses:0,fixtures:0,detail:0,submerged:0,floating:0};
function checkPack(id,tier,fit,parts) {
  if (!atlas) return;
  const entry=atlas.groups.find(g=>g.id===id).variants.find(v=>v.tier===tier);
  assert.equal(entry.groundHash,fit.hash,id+' stale '+tier+' terrain');
  assert.equal(entry.parts.length,parts.length);
  for (const [i,part] of entry.parts.entries()) {
    const data=read(join(pack,'Meshes',part.name+'.kwm')),ref=parts[i];
    assert.equal(sha(data),part.hash);
    assert.equal(data.length,ref.length);
    for (let j=0;j<part.vertices;j++) {
      const off=16+56*j;
      for (const k of [0,4,8]) assert.equal(data.readFloatLE(off+k),ref.readFloatLE(off+k));
    }
  }
}
for (const {row,site} of selected) {
  const id=row.asset,fit=fits.get(id),source=bytes(id),doc=await readModel(source,id);
  const e={...site,...row,fitTilt:site.fitTilt || site.id==='palace-kr-hwaseong-haenggung'};
  if (site.collF) {
    const data=JSON.parse(read(new URL('data/lm-coll/'+(site.collG||site.id)+'.json',pub)));
    e.coll=site.collG?data[site.id]:data;
  }
  const meshes=[];
  doc.getRoot().listScenes()[0].traverse(node=>{
    for (const p of node.getMesh()?.listPrimitives()??[]) {
      const pos=p.getAttribute('POSITION'),g=new THREE.BufferGeometry();
      const v=new Float32Array(3*pos.getCount());
      for (let j=0;j<pos.getCount();j++) v.set(pos.getElement(j,[]),j*3);
      g.setAttribute('position',new THREE.BufferAttribute(v,3));
      if (p.getIndices()) g.setIndex(new THREE.BufferAttribute(p.getIndices().getArray(),1));
      const m=new THREE.Mesh(g);
      new THREE.Matrix4().fromArray(node.getWorldMatrix()).decompose(m.position,m.quaternion,m.scale);
      meshes.push(m);
    }
  });
  const web=G.prepare(e,meshes),anchor=approachHeight(row,H)+row.yOff;
  assert(web.conform(e,H,anchor,null,anchor));
  if (!e.fitTilt) for (const [i,polygon] of web.coll.entries()) {
    if (!Number.isFinite(web.base[i])) continue;
    const offset=anchor+web.base[i]*row.scale-G.lowGround(e,polygon,H);
    assert(Math.abs(offset+web.delta[i]*row.scale+SINK)<1e-6);
    const before=offset+(site.fitProps?SINK-PSINK:0);
    if (before< -1) totals.submerged++;
    if (before>1) totals.floating++;
    totals[site.fitProps?'fixtures':'houses']++;
  }
  const original=encoded(doc);
  fit.apply(doc);
  const corrected=encoded(doc),v=new THREE.Vector3();
  assert.equal(corrected.length,meshes.length);
  for (const [i,m] of meshes.entries()) {
    const raw=original[i],native=corrected[i],p=m.geometry.attributes.position;
    assert(raw.subarray(16+p.count*56).equals(native.subarray(16+p.count*56)));
    for (let j=0;j<p.count;j++) {
      const k=16+56*j;
      v.fromBufferAttribute(p,j).applyMatrix4(m.matrix);
      assert(Math.abs(native.readFloatLE(k+8)-v.y*100)<.01,id+' web height');
      assert(Math.abs(native.readFloatLE(k)-raw.readFloatLE(k))<.01,id+' north drift');
      assert(Math.abs(native.readFloatLE(k+4)-raw.readFloatLE(k+4))<.01,id+' east drift');
      assert(native.subarray(k+12,k+56).equals(raw.subarray(k+12,k+56)),id+' paint or normals changed');
    }
    totals.vertices+=p.count;
    m.geometry.dispose();m.material.dispose();
  }
  checkPack(id,'base',fit,corrected);
  if (!art) continue;
  const made=await heritageDetail(id,source,fit) ?? await furnitureDetail(id,source,row,packSeason(),fit);
  if (!made) continue;
  const detailed=encoded(await readModel(made.glb,id));
  if (made.items) {
    const plain=await furnitureDetail(id,source,row,packSeason());
    assert.equal(made.added,plain.added);
    assert.equal(made.removed,plain.removed);
    assert.equal(made.items.length,plain.items.length);
    assert(made.items.some((a,i)=>Math.abs(a.y-plain.items[i].y)>1));
    for (const [i,item] of made.items.entries()) {
      const prev=plain.items[i];
      assert.equal(item.key,prev.key);
      assert(Math.hypot(item.x-prev.x,item.z-prev.z)<.0001);
    }
  } else {
    // Jeonju's third compound splits the original mesh by materials.
    // Check that every detail position still comes from a fitted vertex.
    const key=(b,k)=>b.readInt32LE(k)+','+b.readInt32LE(k+4)+','+b.readInt32LE(k+8);
    const source=new Set();
    for(const part of corrected) for(let i=0;i<part.readUInt32LE(4);i++) source.add(key(part,16+i*56));
    for(const part of detailed) for(let i=0;i<part.readUInt32LE(4);i++) assert(source.has(key(part,16+i*56)),id);
  }
  checkPack(id,'detail',fit,detailed);
  totals.detail++;
}
assert(totals.submerged>0 && totals.floating>0);
assert(totals.fixtures>0 && totals.houses>0);
if (art) assert(totals.detail);
assert.equal(globalThis.fetch,prior);
console.log('[PASS] Original per-house and street fit, pivots, paint and topology',fits.size,'landmarks',totals);
