// node tests/station-gangnam-towers.mjs
// Check the actual compressed, transformed geometry against live scene colliders.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

const pub = path => new URL('../public/' + path, import.meta.url);
const { meta, farShapes } = JSON.parse(fs.readFileSync(pub('data/landmarks-meta.json')));
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

for (const [id, heights, maxTris, kib] of [
  ['gfc-tower', [208.15, 23.8], 13000, 160],
  ['samsung-seocho', [209.35, 153.85, 154.85], 28000, 320],
]) {
  const { glb, coll, ry } = meta.find(entry => entry.id === id);
  // The showroom shares the old C footprint, but its roof garden has
  // its own low collision volume. Raised fixtures are not tower walls.
  const solids = coll.filter(box => box[6] == null);
  const garden = id === 'samsung-seocho';
  assert.equal(solids.length, heights.length + Number(garden));
  if (garden) {
    assert.equal(solids[0][2], solids[3][3], 'C meets the showroom');
    assert.equal(solids[3][4], 21.88);
    assert.deepEqual(solids.slice(0,3).map(b => b[4]), heights);
  }
  const shape = farShapes[id];
  assert.ok(shape.every(box => box[7] === ry));
  const file = pub(glb), bytes = fs.statSync(file).size;
  const root = (await io.readBinary(fs.readFileSync(file))).getRoot();
  assert.equal(root.listTextures().length, 0);
  assert.equal(root.listAnimations().length, 0);
  assert.ok(bytes <= kib * 1024, id + ' transfer');
  const maxima = solids.map(() => -Infinity);
  const lights = new Set(), litFloors = new Set();
  let triangles = 0, draws = 0, entrances = 0, crown = 0;
  for (const node of root.listNodes()) {
    const m = node.getWorldMatrix();
    for (const p of node.getMesh()?.listPrimitives() || []) {
      draws++;
      const material = p.getMaterial();
      const lit = material.getEmissiveFactor().some(x => x > .01);
      if (lit) lights.add(material);
      assert.equal(material.getAlphaMode(), 'OPAQUE');
      assert.ok(p.getAttribute('NORMAL') && p.getAttribute('COLOR_0'));
      const pos = p.getAttribute('POSITION');
      const verts = Array.from({ length: pos.getCount() }, (_, i) => {
        const [u, v, w] = pos.getElement(i, []);
        const [x, y, z] = [0, 1, 2].map(j => m[j]*u + m[4+j]*v + m[8+j]*w + m[12+j]);
        if (lit && y < 12) entrances++;
        if (lit && y > 192) crown++;
        if (lit && y > 25 && y < 150) litFloors.add(Math.floor(y/4));
        // The east and south entrance canopies clear pedestrians. Stairs
        // and foundations have to stay within their actual obstacle box.
        const pad = y < 5 ? .015 : 2.1;
        const box = solids.findIndex(([a, b, c, d]) =>
          x >= a-pad && x <= b+pad && z >= c-pad && z <= d+pad);
        assert.ok(box >= 0, `${id} outside footprint at ${x},${y},${z}`);
        maxima[box] = Math.max(maxima[box], y);
        return { x, y, z };
      });
      const indices = p.getIndices().getArray();
      triangles += indices.length/3;
      for (let j = 0; j < indices.length; j += 3) {
        const a = verts[indices[j]], b = verts[indices[j+1]], c = verts[indices[j+2]];
        if (id === 'samsung-seocho') {
          assert.ok(Math.max(a.x, b.x, c.x) < -6.3 || Math.min(a.x, b.x, c.x) > 2.5,
            'Triangle crosses Seocho-daero 74-gil');
        }
        if (lit && Math.min(a.y, b.y, c.y) > 25 && Math.max(a.y, b.y, c.y) < 150) {
          assert.ok(Math.max(a.x, b.x, c.x)-Math.min(a.x, b.x, c.x) < 14 &&
            Math.max(a.z, b.z, c.z)-Math.min(a.z, b.z, c.z) < 14,
          'Office lighting spans an entire facade');
        }
      }
    }
  }
  heights.forEach((h, i) => assert.ok(Math.abs(maxima[i]-h) < .015,
    `${id} volume ${i} roof ${maxima[i]} != ${h}`));
  if (garden) {
    assert.ok(maxima[3] > 26 && maxima[3] < 28.5, 'garden stays beneath C');
    assert.equal(shape.length, 4);
    for (let i=0; i<3; i++) assert.ok(Math.abs(shape[i][2]+shape[i][5]-heights[i]) < .015, 'far roof');
    assert.ok(Math.abs(shape[3][2]+shape[3][5]-22.66) < .015, 'far terrace');
  }
  assert.equal(lights.size, 2, id + ' warm and cool lights');
  assert.ok(entrances && crown && litFloors.size >= 20, id + ' night profile');
  assert.ok(draws <= 5 && triangles <= maxTris, id + ' mesh budget');
  console.log({ id, draws, triangles, bytes });
}
