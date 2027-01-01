import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { decodeChunk } from '../src/chunk-decode.js';

const id = 'sindorim-techno-mart';
const load = f => JSON.parse(readFileSync(f+'.json'));
const asset = load('public/data/landmarks-meta').meta.find(m => m.id === id);
const manifest = load('contributions/assets/'+id), {origin} = load('public/chunks/manifest');
assert.equal(manifest.name,load('public/i18n/en')[asset.name]+' ('+asset.name+')');
assert.deepEqual(manifest.files,[asset.glb]);
const cx = (asset.lon-origin.lon)*origin.kx, cz = (origin.lat-asset.lat)*origin.kz;
const podium = decodeChunk(readFileSync('public/chunks/c_-16_13.bin')).buildings[16];
const bytes = readFileSync('public/'+asset.glb);
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
const root = (await io.readBinary(bytes)).getRoot();
assert.equal(root.listTextures().length,0);
assert.equal(root.listMaterials().filter(m => m.getEmissiveFactor()[0]>0).length,1);
let tris=0, draws=0;
const vertices = [];
for (const node of root.listNodes()) for (const prim of node.getMesh().listPrimitives()) {
  const pos = prim.getAttribute('POSITION'), mat = node.getWorldMatrix();
  draws++;
  tris += prim.getIndices().getCount()/3;
  for (let i=0;i<pos.getCount();i++) {
    const v = pos.getElement(i,[]);
    const axis = j => mat[j]*v[0] + mat[j+4]*v[1] + mat[j+8]*v[2] + mat[j+12];
    const y = axis(1)+(asset.yOff || 0);
    assert.ok(y>=4.51 && y<=asset.coll[0].h+0.01,'mall entrance obscured or crown too tall');
    vertices.push([axis(0),y,axis(2)]);
  }
}
// All corners of the existing podium must still have a connected skin above
// the shop doors. Compare the shipped mesh with the streamed polygon in metres.
const at = h => vertices.filter(p => Math.abs(p[1]-h)<0.005);
assert.equal(podium.h,56);
assert.equal(podium.pts.length,56);
assert.equal(asset.h,182);
assert.ok(asset.walkableRoof);
const skirt = at(4.8+asset.yOff);
for (let i=0;i<podium.pts.length;i+=2) {
  const x = podium.pts[i]-cx, z = podium.pts[i+1]-cz;
  assert.ok(skirt.some(([a,,b]) => Math.hypot(a-x,b-z)<0.51),'skin detached at corner '+i/2);
}
// The retail roof stays accessible beside the much smaller tower. Check
// the shipped vertices with the same terrain correction as the roof collider.
assert.equal(asset.coll.length,1);
const [tower] = asset.coll;
assert.equal(tower.pts.length,4);
assert.ok(Math.abs(tower.h-asset.h-asset.yOff)<0.005);
const top = at(tower.h), bottom = at(podium.h+asset.yOff);
for (const [x,z] of tower.pts) for (const points of [top,bottom]) {
  assert.ok(points.some(([a,,b]) => Math.hypot(a-x,b-z)<0.008),'tower seam at '+[x,z]);
}
// Ensure a misplaced wall or a distant chunk's footprint cannot balloon the
// upper storeys back to the width of the entire mall.
for (const [x,y,z] of vertices) if (y>podium.h+0.1) {
  for (const [[a,b],[u,v]] of tower.pts.map((p,i) => [p,tower.pts[(i+1)%4]])) {
    const distance = ((z-b)*(u-a)-(x-a)*(v-b))/Math.hypot(u-a,v-b);
    assert.ok(distance>=-0.9,'office skin outside tower at '+[x,y,z]);
  }
}
assert.ok(tris<6600 && draws===3 && bytes.length<=245*1024);
assert.ok(gzipSync(bytes).length<=85*1024);
console.log(id,tris,'triangles,',draws,'draws,',bytes.length,'bytes');
