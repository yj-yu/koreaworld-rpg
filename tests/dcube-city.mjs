// Validate the three separate roof heights against the mesh as shipped.
// The original 190 m monolith must not cover the retail roof again.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { validateBytes } from 'gltf-validator';
import { decodeChunk } from '../src/chunk-decode.js';
import { heightAt } from '../scripts/bake-props.mjs';

const id = 'dcube-city', load = f => JSON.parse(readFileSync(f+'.json'));
const registry = load('public/data/landmarks-meta');
const matches = registry.meta.filter(a => a.id === id);
assert.equal(matches.length,1);
const [asset] = matches, {origin} = load('public/chunks/manifest');
const source = load('contributions/assets/'+id);
assert.equal(source.name,load('public/i18n/en')[asset.name]+' ('+asset.name+')');
assert.deepEqual(source.files,[asset.glb]);
assert.ok(asset.inline && asset.walkableRoof && asset.approxDims && asset.approxFacade);
assert.equal(asset.h,189);
assert.equal(asset.coll.length,2);
const sx = (asset.lon-origin.lon)*origin.kx, sz = (origin.lat-asset.lat)*origin.kz;
const podium = decodeChunk(readFileSync('public/chunks/c_-16_12.bin')).buildings[42];
assert.equal(podium.h,40);
assert.equal(podium.pts.length,238);
const points = Array.from({length:119},(_,i)=>[podium.pts[2*i],podium.pts[2*i+1]]);
const avg = f => points.reduce((sum,p)=>sum+f(...p)/points.length,0);
const base = Math.min(heightAt(avg(x=>x),avg((x,z)=>z)),avg(heightAt));
const dem = load('public/data/world-static').landmarkDemY[id];
assert.ok(Math.abs(dem-heightAt(sx,sz))<.01 && Math.abs(base-dem-asset.yOff)<.015);

const bytes = readFileSync('public/'+asset.glb);
const {issues} = await validateBytes(bytes);
assert.equal(issues.numErrors+issues.numWarnings,0);
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
const root = (await io.readBinary(bytes)).getRoot();
assert.equal(root.listTextures().length,0);
assert.equal(root.listMaterials().filter(m=>m.getEmissiveFactor()[0]>0).length,1);
let tris = 0, draws = 0;
const vertices = [], capArea = new Map([[189,0],[56,0]]);
for (const node of root.listNodes()) for (const prim of node.getMesh().listPrimitives()) {
  const pos = prim.getAttribute('POSITION'), matrix = node.getWorldMatrix();
  const offset = vertices.length;
  draws++;
  tris += prim.getIndices().getCount()/3;
  for (let i=0;i<pos.getCount();i++) {
    const p = pos.getElement(i,[]);
    const axis = j => matrix[j]*p[0]+matrix[j+4]*p[1]+matrix[j+8]*p[2]+matrix[j+12];
    assert.ok(axis(1)>=4.79 && axis(1)<=189.01,'obstructed shop or tall crown');
    assert.ok(Math.hypot(axis(0),axis(2))<asset.r);
    vertices.push([axis(0),axis(1),axis(2)]);
  }
  // A cap with inverted winding vanishes from a flying player's view even
  // when all of the wall vertices still agree with the collision footprint.
  const idx = prim.getIndices().getArray();
  for(let k=0;k<idx.length;k+=3){
    const [x,h,z] = vertices[offset+idx[k]];
    if (!capArea.has(h)) continue;
    const [u,s,v] = vertices[offset+idx[k+1]], [a,t,b] = vertices[offset+idx[k+2]];
    if (h!==s || h!==t) continue;
    const area = ((v-z)*(a-x)-(u-x)*(b-z))*.5;
    assert.ok(area>0,'roof facing down');
    capArea.set(h,capArea.get(h)+area);
  }
}
const row = h => vertices.filter(([,y])=>Math.abs(y-h)<.005);
const skirt = row(4.8);
for(const [x,z] of points) {
  // Curved frontage uses longer segments than the raw survey. Check it
  // against the whole lower edge rather than the nearest control point.
  const close = skirt.some(([a,,b],i)=>{
    if (i%2) return false;
    const [c,,d] = skirt[i+1], dx=c-a, dz=d-b;
    const t = Math.min(1,Math.max(0,((x-sx-a)*dx+(z-sz-b)*dz)/(dx*dx+dz*dz||1)));
    return Math.hypot(x-sx-a-t*dx,z-sz-b-t*dz)<.68;
  });
  assert.ok(close,'mall cladding misses '+[x,z]);
}
const baseRow = row(40);
for (const [j,h] of [189,56].entries()) {
  const tier = asset.coll[j], top = row(h);
  assert.ok(Math.abs(tier.h-h-asset.yOff)<.001);
  assert.ok(tier.pts.length>12,'curve lost');
  const polygonArea = tier.pts.reduce((sum,[x,z],i,pts)=>{
    const [u,v] = pts[(i+1)%pts.length];
    return sum+(x*v-z*u)*.5;
  },0);
  assert.ok(Math.abs(capArea.get(h)-polygonArea)<.25,'uncovered tier '+h);
  for(const [x,z] of tier.pts) for (const plane of [baseRow,top]) {
    assert.ok(plane.some(([a,,b])=>Math.hypot(x-a,z-b)<.007),'roof collision mismatch');
  }
}
// No part of the arts wing may rise to office height, including the old
// full-block skyline proxy. The tall part faces east across the platforms.
assert.ok(vertices.every(([x,y,z])=>y<=56 || (x>-16 && z<3 && z>-43)));
assert.ok(asset.far && registry.farShapes[id].some(([op,x,,z,rx,rz,,,h])=>
  op==='f' && x>10 && z<-15 && rx<=28 && rz<=20 && h===189));
const packed = gzipSync(bytes).length;
assert.ok(tris<13500 && draws===3 && bytes.length<500*1024 && packed<155*1024);
console.log('[PASS] D-Cube City', {tris,draws,bytes:bytes.length,packed});
