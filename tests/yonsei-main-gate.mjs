// Sinchon entrance, metres in the unrotated Y-up frame.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

const path = new URL('../public/models/heroes/uni-yonsei-gate.glb', import.meta.url);
const {meta} = JSON.parse(fs.readFileSync(new URL('../public/data/landmarks-meta.json', import.meta.url)));
const {coll} = meta.find(row => row.id === 'uni-yonsei-gate');
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'meshopt.decoder': MeshoptDecoder});
const root = (await io.readBinary(fs.readFileSync(path))).getRoot();
const bounds = coll.map(() => [Infinity,-Infinity,Infinity,-Infinity,-Infinity]);
const rows = [0,0], pockets = [0,0];
const eps = .005;
for (const node of root.listNodes()) {
  const m = node.getWorldMatrix();
  for (const p of node.getMesh()?.listPrimitives() || []) {
    const mat = p.getMaterial().getName();
    const pos = p.getAttribute('POSITION');
    const island = Array.from({length:pos.getCount()}, (_, i) => {
      const [a,b,c] = pos.getElement(i, []);
      const [x,y,z] = [0,1,2].map(j => a*m[j]+b*m[j+4]+c*m[j+8]+m[j+12]);
      if (mat === 'Baegyang_planting') {
        assert.ok(Math.abs(x) >= 5.04 && Math.abs(x) < 14 && z >= -58 && z <= 15.01);
        return 3;
      }
      const k = coll.findIndex(([l,r,n,f]) => x >= l-eps && x <= r+eps && z >= n-eps && z <= f+eps);
      assert.ok(k >= 0, JSON.stringify({mat,x,y,z}));
      const [l,r,n,f,h] = bounds[k];
      bounds[k] = [Math.min(x,l),Math.max(x,r),Math.min(z,n),Math.max(z,f),Math.max(h,y)];
      if (mat === 'Night_Glow_Plaque') {
        assert.ok(k === 2 && z > 12.79, 'Raised inscription must face the street');
        rows[Number(y > .36)]++;
      }
      if (k < 2 && mat === 'Architectural_metal' && z > 0 && z < 1.7 && y > 0 && y < 1.8) pockets[k]++;
      return k;
    });
    const indices = p.getIndices().getArray();
    for (let i=0; i<indices.length; i+=3) {
      assert.equal(island[indices[i]], island[indices[i+1]]);
      assert.equal(island[indices[i]], island[indices[i+2]]);
    }
  }
}
for (const [i,box] of bounds.entries()) {
  assert.ok(box.every((v,j) => Math.abs(v-coll[i][j]) < eps), JSON.stringify({box,expected:coll[i]}));
}
assert.ok(rows.every(n => n > 100) && pockets.every(n => n > 100));
console.log('[PASS] Yonsei wall pockets, separate inscription rows and three collision envelopes');
