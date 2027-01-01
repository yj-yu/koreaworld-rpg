// Check the actual compressed Blender meshes and their distant silhouettes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getBounds, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from '../public/lib/meshopt_decoder.js';

const read = path => readFileSync('public/' + path);
const { meta, farShapes } = JSON.parse(read('data/landmarks-meta.json'));
const { heroLandmarks } = JSON.parse(read('data/world-static.json'));
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

for (const id of ['bank-of-korea', 'kyobo-gwanghwamun', 'doota-mall']) {
  const entry = meta.find(m => m.id === id);
  const { h } = heroLandmarks.find(m => m.id === id);
  assert.ok(entry.approxDims && entry.approxFacade && entry.far, id);
  const bytes = read(entry.glb);
  const scene = (await io.readBinary(bytes)).getRoot().getDefaultScene();
  const { min, max } = getBounds(scene);
  const distantTop = Math.max(...farShapes[id].map(s => s[2] + s[s[0] === 'f' ? 8 : 5]));
  assert.ok(min[1] < 0 && Math.abs(max[1] - h) < 1, id);
  // Small aerials disappear at long range.
  assert.ok(Math.abs(max[1] - distantTop) < 5, id);
  const lightMaps = new Set();
  let triangles = 0, calls = 0, lights = 0;
  scene.traverse(node => {
    for (const p of node.getMesh()?.listPrimitives() ?? []) {
      const mat = p.getMaterial();
      if (mat.getEmissiveFactor().some(x => x > 0)) lights++;
      for (const info of [mat.getEmissiveTextureInfo(), mat.getBaseColorTextureInfo()]) {
        if (info) assert.ok(p.getAttribute('TEXCOORD_' + info.getTexCoord()), id);
      }
      if (mat.getEmissiveTexture()) lightMaps.add(mat.getEmissiveTexture());
      if (id === 'doota-mall') {
        // Meshopt stores a per-node transform. Check world coordinates so
        // a door or canopy extending onto the mapped sidewalk fails here.
        const pos = p.getAttribute('POSITION'), m = node.getWorldMatrix();
        for (let i = 0; i < pos.getCount(); i++) {
          const [a, b, c] = pos.getElement(i, []);
          const x = a*m[0]+b*m[4]+c*m[8]+m[12], y = a*m[1]+b*m[5]+c*m[9]+m[13], z = a*m[2]+b*m[6]+c*m[10]+m[14];
          assert.ok(entry.coll.some(([l,r,f,t,h]) => l-.01 <= x && x <= r+.01 && f-.01 <= z && z <= t+.01 && y <= h+.01), id);
        }
      }
      triangles += p.getIndices().getCount() / 3;
      calls++;
    }
  });
  if (id === 'doota-mall') {
    assert.equal(lightMaps.size, 1, 'share the embedded dining, shop and office atlas');
    assert.deepEqual([...lightMaps][0].getSize(), [256, 256]);
    assert.ok(triangles < 18000 && bytes.length < 290000, id);
  }
  console.log(id, { triangles, calls, bytes: bytes.length });
  assert.ok(lights > 0 && calls <= 6 && triangles < 30000 && bytes.length < 450000, id);
}
