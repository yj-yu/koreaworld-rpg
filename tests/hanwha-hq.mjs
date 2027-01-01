// Check the deployed asset rather than counts reported by its generator.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { validateBytes } from 'gltf-validator';
import { decodeChunk } from '../src/chunk-decode.js';
import { heightAt } from '../scripts/bake-props.mjs';

const json = f => JSON.parse(readFileSync(f+'.json'));
const id = 'hanwha-hq';
const list = json('public/data/landmarks-meta').meta.filter(m => m.id===id);
assert.equal(list.length,1);
const [m] = list;
const { origin } = json('public/chunks/manifest');
const x = (m.lon-origin.lon)*origin.kx, z = (origin.lat-m.lat)*origin.kz;
const { h, pts } = decodeChunk(readFileSync('public/chunks/c_1_-1.bin')).buildings[332];
assert.equal(h,118.4);
assert.equal(m.h,h);
assert.equal(pts.length,24);
assert.ok(m.inline && !m.far && !m.coll.length && m.near<=900);
assert.ok(m.approxDims && m.approxFacade);
const { landmarkDemY, heroLandmarks } = json('public/data/world-static');
assert.ok(!heroLandmarks.some(row => row.id===id),'must retain street-level building');
const outline = Array.from({length:12}, (_,i)=>[pts[2*i]-x,pts[2*i+1]-z]);
const avg = fn => outline.reduce((s,[u,v])=>s+fn(u+x,v+z),0)/outline.length;
const foundation = Math.min(heightAt(avg(u=>u),avg((_,v)=>v)), avg(heightAt));
assert.ok(Math.abs(landmarkDemY[id]+m.yOff-foundation)<.015);
const manifest = json('contributions/assets/'+id);
assert.deepEqual(manifest.files,[m.glb]);
assert.equal(manifest.name,json('public/i18n/en')[m.name]+' ('+m.name+')');

const bytes = readFileSync('public/'+m.glb);
const { issues } = await validateBytes(bytes);
assert.equal(issues.numErrors+issues.numWarnings,0);
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
const root = (await io.readBinary(bytes)).getRoot();
assert.equal(root.listTextures().length,0);
assert.equal(root.listMaterials().filter(mat=>mat.getEmissiveFactor()[0]>0).length,1);

const segments = outline.map(([a,b],i)=>{
  const [u,v] = outline[(i+1)%outline.length];
  return [a,b,u-a,v-b];
});
// Check the two recessed sides too. A convex hull would bridge both jogs
// and push the windows several metres away from the backing structure.
function checkWall(u,v) {
  let inside = false, dist = Infinity;
  for (const [a,b,dx,dz] of segments) {
    if ((b>v)!==(b+dz>v) && u<a+dx*(v-b)/dz) inside = !inside;
    const t = Math.max(0,Math.min(1,((u-a)*dx+(v-b)*dz)/(dx*dx+dz*dz)));
    dist = Math.min(dist,Math.hypot(u-a-t*dx,v-b-t*dz));
  }
  assert.ok(!inside && dist>.08 && dist<.82,'facade disconnected at '+[u,v]);
}
let tris=0, draws=0, area=0, collectors=0;
const skirt = [];
for (const n of root.listNodes()) for (const p of n.getMesh().listPrimitives()) {
  const pos = p.getAttribute('POSITION'), mat = n.getWorldMatrix();
  const V = Array.from({length:pos.getCount()},(_,i)=>{
    const s = pos.getElement(i,[]);
    const [u,y,v] = [0,1,2].map(k=>mat[k]*s[0]+mat[k+4]*s[1]+mat[k+8]*s[2]+mat[k+12]);
    assert.ok(y>=4.79 && y<h+.18 && Math.hypot(u,v)<m.r,'shop or roof clearance');
    if (y<4.81) skirt.push([u,v]);
    if (y<h+.1) checkWall(u,v);
    return [u,y,v];
  });
  const idx = p.getIndices().getArray();
  draws++;
  tris += idx.length/3;
  for (let i=0;i<idx.length;i+=3) {
    const [a,y,b]=V[idx[i]], [c,Y,d]=V[idx[i+1]], [e,H,f]=V[idx[i+2]];
    const vertical = (b-d)*(e-a)+(c-a)*(f-b);
    if (Math.min(y,Y,H)>h) {
      assert.ok(vertical<0,'wrong roof winding');
      if (y<h+.11) area -= vertical*.5;
    } else {
      checkWall((a+c+e)/3,(b+d+f)/3);
      if (p.getMaterial().getName()==='glazing' && Math.abs(vertical)>.08) {
        // Photovoltaic shades must project outwards on sun-facing bays.
        assert.ok(vertical<0 && b>0 && y>48,'solar shade on wrong face');
        collectors++;
      }
    }
  }
}
for (const [u,v] of outline) assert.ok(skirt.some(([a,b])=>Math.hypot(u-a,v-b)<.4),'uncovered corner');
assert.ok(area>2100 && area<2210 && collectors>300);
const packed = gzipSync(bytes).length;
assert.ok(tris<=10000 && draws<=3 && bytes.length<400000 && packed<150000);
console.log('[PASS] Hanwha HQ courtyard clearance, roof, sun-facing shades', {tris,draws,bytes:bytes.length,packed});
