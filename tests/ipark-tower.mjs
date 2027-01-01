// The I-Park ring belongs to one existing occupied block. Check the live
// landmark manager across the low-spec boundary and the entry signs below it.
import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import { Box3, Raycaster, Scene, Vector3 } from 'three';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';
import { minAreaRect } from '../src/footprint-metrics.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const id='ipark-tower', name='현대아이파크타워';
const bytes=p=>read('public/'+p);
const json=p=>JSON.parse(bytes(p+'.json'));
const buffer=p=>Uint8Array.from(bytes('chunks/'+p+'.bin')).buffer;
const source=decodeChunk(buffer('c_14_11')).buildings[137];
const { cx:x,cz:z }=minAreaRect(source.pts);
const distance=(a,b)=>Math.hypot(a-x,b-z);
assert.ok(source.pts.length===22 && Math.abs(source.h-94.1)<.001 && distance(7338.924,5865.683)<.005);
const hlod=decodeHLOD(buffer('hlod')).filter(b=>distance(b.cx,b.cz)<8);
assert.ok(hlod.length===1 && Math.abs(hlod[0].h-source.h)<.01);
const doc=json('data/landmarks-meta');
const matches=doc.meta.filter(m=>m.id===id || m.name===name || m.glb==='models/heroes/'+id+'.glb');
assert.equal(matches.length,1);
const [site]=matches;
assert.ok(site.inline && !site.far && !site.coll.length && !doc.farShapes[id]);
assert.ok(Math.abs(site.h-source.h)<.01 && site.approxDims && site.approxFacade);
assert.ok(!WORLD_STATIC.heroLandmarks.some(m=>m.id===id));
assert.ok(!json('data/tower-names').some(([u,v,,,,,,s])=>s===name&&distance(u,v)<38),
  'The four inferred roof labels would show when detail unloads');
assert.ok(json('i18n/en')[name]);
const signs=json('chunks/s_14_11');
for(const s of [name,'포니정홀','던킨현대아이파크','엠에프지코리아매드포갈']) {
  assert.ok(signs.some(([u,v,,,t])=>t===s && distance(u,v)<38),s);
}

const restore=localLandmarkFiles();
let lm;
try {
  const files=globalThis.fetch;
  globalThis.fetch=async u=>u==='data/landmarks-meta.json'
    ? Response.json({...doc,meta:matches}) : files(u);
  const {createLandmarkManager}=await import('../src/landmarks/index.js');
  lm=createLandmarkManager({scene:new Scene(),heightAt,nearScale:()=>.6});
  const e=lm.get(id);
  assert.ok(distance(e.x,e.z)<.005 && Math.abs(e.demY-heightAt(x,z))<.005);
  assert.ok(!e.farMesh && !e.footprints.length);
  const pos=d=>({x:x+d,z});
  function visible(d,show) {
    lm.update(pos(d));
    assert.equal(e.nearGroup.visible,show);
  }
  const edge=site.near*.6;
  visible(edge+site.pre+10,false);
  visible(0,false);
  await lm.ensureNear(pos(0));
  visible(0,true);
  visible(edge+1,false);
  visible(644,true); // Yeongdong-daero, looking north from Samseong
  visible(0,true);
  const meshes=e.nearGroup.children.filter(o=>o.isMesh);
  const tris=meshes.reduce((n,o)=>n+o.geometry.index.count/3,0);
  assert.ok(tris>5000 && tris<18000 && meshes.length<=3 && bytes(site.glb).length<425000);
  const glow=meshes.filter(o=>o.material.emissiveMap);
  assert.equal(glow.length,1);
  for(const [id,k] of [['noon',0],['sunset',.55],['night',1]]) {
    lm.setTod({id});
    assert.ok(Math.abs(glow[0].material.emissiveIntensity-site.emissiveNight*k)<1e-5);
  }
  const bounds=new Box3().setFromObject(e.nearGroup,true);
  assert.ok(bounds.min.y>e.y+4.6 && Math.abs(bounds.max.y-e.y-105.4)<.04);
  const c=.41423486278,s=.91017002722;
  const at=(a,h,d)=>new Vector3(x+a*c-d*s,e.y+h,z+a*s+d*c);
  const hits=(from,to)=>{
    const v=to.clone().sub(from);
    return new Raycaster(from,v.clone().normalize(),0,v.length()).intersectObjects(meshes,false).length;
  };
  // Street tenant blades fit through recesses in the lower glass. Sightlines
  // from both directions must reach the original sign, including its tip.
  for(const u of [-31.57,-9.45]) for(const delta of [-2,0,2]) {
    assert.equal(hits(at(u+delta,1.65,17),at(u,6.84,10.28)),0);
  }
  // Rear wall plaque, just under the new sill.
  assert.equal(hits(at(7.1,3.2,-17),at(7.1,4.59,-9.83)),0);
  assert.ok(hits(at(0,92,28),at(0,92,10.208))>0, 'cover the inferred upper tenant name');
  const bins=new Set(), point=new Vector3();
  for(const m of meshes) {
    const p=m.geometry.getAttribute('position');
    for(let i=0;i<p.count;i++) {
      point.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
      const a=point.x-x,b=point.z-z,depth=-a*s+b*c;
      const u=a*c+b*s-6.04,v=point.y-e.y-55.8;
      if(depth>11 && Math.abs(Math.hypot(u,v)-203*.3048/2)<.045) {
        bins.add(Math.floor((Math.atan2(v,u)+Math.PI)*24/Math.PI)%48);
      }
    }
  }
  assert.equal(bins.size,48,'the full 203-foot metal ring');
  console.log(id,meshes.length,'draws',tris,'triangles',bytes(site.glb).length,'bytes');
} finally {
  lm?.dispose();
  restore();
}
