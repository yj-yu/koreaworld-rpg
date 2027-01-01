// Test the installed mesh in the same terrain and collider as a pedestrian.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, Vector3 } from 'three';
import { ALLOWED_EXT, inspectGlb } from '../public/contribute/asset-checks.mjs';
import { decodeChunk, decodeTerrainTile } from '../src/chunk-format.js';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import '../scripts/lib/world-static.mjs';

const read = rel => readFileSync(new URL('../public/'+rel,import.meta.url));
const info = JSON.parse(read('data/landmarks-meta.json'));
const id='yeongdong-works';
const sites = info.meta.filter(m=>m.id===id || m.glb==='models/heroes/'+id+'.glb');
assert.equal(sites.length,1);
const [site]=sites;
assert.ok(site.inline && site.approxDims && site.approxFacade && !site.far && site.near<=950);
assert.match(JSON.parse(read('i18n/en.json'))[site.name], /Yeongdong-daero/);
const stats=inspectGlb(read(site.glb));
// This shipped scene uses the landmark manager's Meshopt decoder. The
// submission preview only accepts uncompressed buffers. Decode the actual
// stream below and check its indices against the GLB's primitive count.
assert.ok(stats.ext.includes('EXT_meshopt_compression'));
assert.ok(stats.ext.every(e=>e==='EXT_meshopt_compression' || ALLOWED_EXT.has(e)));
assert.equal(stats.missingUv,0);
assert.equal(stats.animations+stats.skins,0);
assert.ok(stats.tris<5200 && stats.drawCalls===1 && stats.bytes<145*1024);
assert.deepEqual(stats.textures.map(t=>[t.w,t.h]),[[512,512]]);
const [mesh]=await landmarkMeshes(site);
assert.equal(mesh.geometry.index.count,3*stats.tris);
const {uv,uv1,color,position}=mesh.geometry.attributes;
assert.ok(uv && uv1 && color && mesh.material.userData.receiveShadow);
assert.equal(mesh.material.emissiveMap.channel,1);

const tiles=[5,6].map(k=>decodeTerrainTile(read('chunks/height_7_'+k+'.bin')));
const ground=(x,z)=>{
  const t=tiles[+(z>=6000)];
  return sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
};
const restore=localLandmarkFiles();
globalThis.fetch=async()=>Response.json({...info,meta:sites});
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const coll=new ChunkCollider(),lm=createLandmarkManager({scene:new Scene(),coll,heightAt:ground});
restore();
const {x,y,z,ry}=lm.get(id);
assert.ok(Math.abs(x-7390)+Math.abs(z-6108)+Math.abs(y-ground(x,z))<.002);
const c=Math.cos(ry),s=Math.sin(ry);
const world=(u,v)=>({x:x+u*c+v*s,z:z-u*s+v*c});
const lanes=[11,12].flatMap(t=>decodeChunk(read('chunks/c_14_'+t+'.bin')).roads);
const seg=[];
for(const {pts,w,c} of lanes)for(let i=2;i<pts.length;i+=2){
  const x=pts[i-2],z=pts[i-1],dx=pts[i]-x,dz=pts[i+1]-z,d2=dx*dx+dz*dz;
  if(d2) seg.push({x,z,dx,dz,d2,w,c});
}
let margin=Infinity,roots=0,maxLift=0;
const islands=site.coll.map(({pts})=>{
  const v=pts.map(p=>p[1]),a=Math.min(...v),b=Math.max(...v);
  assert.ok(b<=-25 || a>=25);
  const p=world(pts.reduce((n,p)=>n+p[0],0)/pts.length,(a+b)/2);
  assert.ok(coll.push({...p},.2,ground(p.x,p.z)+.5));
  return {a,b,count:0};
});
const p=new Vector3();
for(let i=0;i<position.count;i++){
  p.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
  const u=p.x*c-p.z*s,v=p.x*s+p.z*c;
  const bay=islands.find(({a,b})=>a-.01<=v && v<=b+.01);
  assert.ok(bay && Math.abs(u-.025*v)<5.91,'object beyond work strip at '+[u,v]);
  bay.count++;
  const X=x+p.x,Z=z+p.z,lift=y+p.y-ground(X,Z);
  if(lift<.01)roots++;
  assert.ok(lift>-.46,'ground change buried equipment '+lift);
  maxLift=Math.max(maxLift,lift);
  for(const r of seg){
    const a=X-r.x,b=Z-r.z,t=Math.min(1,Math.max(0,(a*r.dx+b*r.dz)/r.d2));
    margin=Math.min(margin,Math.sqrt((a-t*r.dx)**2+(b-t*r.dz)**2)-r.w/2);
  }
}
assert.ok(islands.length===11 && islands.every(b=>b.count>60));
assert.ok(margin>4.5 && roots>140 && maxLift>3.6 && maxLift<4.5,JSON.stringify({margin,roots,maxLift}));
for(let u=-52;u<53;u+=.5)for(let v=-24;v<=24;v+=2){
  const p=world(u,v);
  assert.ok(!coll.push({...p},.46,ground(p.x,p.z)+.5),'crossing or stop bar blocked');
}
// Check the whole usable width of both carriageways for car or pedestrian contacts.
let checks=0;
for(const r of seg)if(r.c===1)for(let i=0,n=Math.ceil(Math.sqrt(r.d2));i<=n;i++){
  const X=r.x+r.dx*i/n,Z=r.z+r.dz*i/n;
  if(Math.abs(X-x)>160 || Math.abs(Z-z)>250)continue;
  for(const side of [-1,0,1]){
    const k=side*(r.w/2-.25)/Math.sqrt(r.d2);
    const p={x:X-r.dz*k,z:Z+r.dx*k};
    assert.ok(!coll.push({...p},.97,ground(p.x,p.z)+.51),'work fence touches live traffic');
    checks++;
  }
}
assert.ok(checks>1900);
console.log('Yeongdong-daero', {checks,roots,margin,maxLift,bytes:stats.bytes,tris:stats.tris});
