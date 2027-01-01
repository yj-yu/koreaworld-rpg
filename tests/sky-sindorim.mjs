// node tests/sky-sindorim.mjs
// Inspect only the shipped geometry. Seam tests live in dcube-city.mjs and
// sindorim-techno-mart.mjs and cover the matching chunk and gameplay colliders.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { validateBytes } from 'gltf-validator';

const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
for (const [id, roof, budget, packedBudget] of [
  ['dcube-city', 189, 13500, 155],
  ['sindorim-techno-mart', 182, 6600, 85],
]) {
  const bytes = readFileSync(new URL('../public/models/heroes/'+id+'.glb', import.meta.url));
  const { issues } = await validateBytes(bytes);
  assert.equal(issues.numWarnings + issues.numErrors, 0, JSON.stringify(issues.messages.slice(0,4)));
  const root = (await io.readBinary(bytes)).getRoot();
  assert.equal(root.listAnimations().length + root.listTextures().length, 0);
  assert.deepEqual(root.listExtensionsRequired().map(x=>x.extensionName), ['KHR_mesh_quantization']);
  const litFloors = new Set();
  let triangles = 0, draws = 0, canopies = 0, storefrontLight = 0, officeLight = 0, officeGlass = 0;
  for (const node of root.listNodes()) {
    const m = node.getWorldMatrix();
    for (const prim of node.getMesh()?.listPrimitives() || []) {
      ++draws;
      const pos = prim.getAttribute('POSITION'), idx = prim.getIndices().getArray();
      const mat = prim.getMaterial(), lit = mat.getEmissiveFactor().some(x=>x>.1);
      const glass = !lit && mat.getRoughnessFactor()<.4;
      assert.ok(prim.getAttribute('COLOR_0') && prim.getAttribute('NORMAL'));
      const points = [];
      for (let j=0;j<pos.getCount();++j) {
        const [a,b,c] = pos.getElement(j,[]);
        const p = [0,1,2].map(i=>m[i]*a+m[4+i]*b+m[8+i]*c+m[12+i]);
        assert.ok(p[1]>=4.795 && p[1]<=roof+.005, id+' storefront or crown height');
        points.push(p);
      }
      triangles += idx.length/3;
      for (let j=0;j<idx.length;j+=3) {
        const [x,y,z] = points[idx[j]], [a,b,c] = points[idx[j+1]], [u,v,w] = points[idx[j+2]];
        const normalY = (c-z)*(u-x)-(a-x)*(w-z);
        if (y===b && y===v && y<5.6 && normalY<0) canopies -= normalY*.5;
        const wallArea = Math.hypot((b-y)*(w-z)-(c-z)*(v-y),(a-x)*(v-y)-(b-y)*(u-x))*.5;
        if (lit && Math.max(y,b,v)<16) storefrontLight += wallArea;
        if (Math.min(y,b,v)<=56) continue;
        if (glass) officeGlass += wallArea;
        if (lit) {
          officeLight += wallArea;
          if (wallArea>1) litFloors.add(Math.floor(Math.min(y,b,v)/5));
        }
      }
    }
  }
  assert.equal(draws,3);
  assert.ok(triangles<budget && gzipSync(bytes).length<packedBudget*1024);
  assert.ok(canopies>55 && storefrontLight>5, id+' missing entrance canopy or evening signage');
  assert.ok(litFloors.size>12 && officeLight>280 && officeLight<officeGlass*.35,
    id+' night lighting must cover a subset of office windows on many floors');
  console.log(id, {triangles,draws,bytes:bytes.length,gzip:gzipSync(bytes).length,
    canopySquareMetres:Math.round(canopies),litHeightBands:litFloors.size});
}
