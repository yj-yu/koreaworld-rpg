import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { decodeChunk } from '../src/chunk-decode.js';

const id = 'gangbyeon-techno-mart';
const load = f => JSON.parse(readFileSync(f+'.json'));
const asset = load('public/data/landmarks-meta').meta.find(m => m.id === id);
const manifest = load('contributions/assets/'+id), {origin} = load('public/chunks/manifest');
assert.equal(manifest.name,load('public/i18n/en')[asset.name]+' ('+asset.name+')');
assert.deepEqual(manifest.files,[asset.glb]);
const cx = (asset.lon-origin.lon)*origin.kx, cz = (origin.lat-asset.lat)*origin.kz;
const podium = decodeChunk(readFileSync('public/chunks/c_20_6.bin')).buildings[96];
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
    assert.ok(y>=4.79 && y<=asset.h+0.01,'mall entrance obscured or crown too tall');
    vertices.push([axis(0),y,axis(2)]);
  }
}
// All corners of the existing podium must still have a connected skin above
// the shop doors. Compare the shipped mesh with the streamed polygon in metres.
const at = h => vertices.filter(p => Math.abs(p[1]-h)<0.005);
const skirt = at(4.8);
for (let i=0;i<podium.pts.length;i+=2) {
  const x = podium.pts[i]-cx, z = podium.pts[i+1]-cz;
  assert.ok(skirt.some(([a,,b]) => Math.hypot(a-x,b-z)<0.51),'skin detached at corner '+i/2);
}
// Check actual office and service core corners against their roof colliders.
// A rotated, unscaled or centred-on-the-mall GLB would miss these even if its
// bounding box and the separate collision-only smoke test were both correct.
assert.equal(asset.coll.length,2);
for (const tier of asset.coll) {
  // Two corners continue uninterrupted through the lower roof to the crown.
  const top = at(tier.h).concat(tier.h<asset.h ? at(asset.h) : []), bottom = at(podium.h);
  for (const [x,z] of tier.pts) for (const points of [top,bottom]) {
    assert.ok(points.some(([a,,b]) => Math.hypot(a-x,b-z)<0.008),'roof mismatch at '+[x,z]);
  }
}
assert.ok(tris<7500 && draws===3 && bytes.length<=285*1024);
assert.ok(gzipSync(bytes).length<=90*1024);
console.log(id,tris,'triangles,',draws,'draws,',bytes.length,'bytes');
