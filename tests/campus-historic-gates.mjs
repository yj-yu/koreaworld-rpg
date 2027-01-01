// node tests/campus-historic-gates.mjs
// Supply the Blender placement JSON as argv[2] to check a new export before registration.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

const source = process.argv[2] || new URL('../public/data/landmarks-meta.json', import.meta.url);
const config = JSON.parse(fs.readFileSync(source, 'utf8'));
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

// Unrotated local coordinates, x limits and minimum headroom in metres.
// Test all three openings at Korea, and both routes at Deungyongmun.
const clearances = {
  yonsei: [[-4.9, 4.9, 4.5]],
  korea: [[-7.38, -5.42, 3], [-2.83, 2.83, 4.8], [5.42, 7.38, 3]],
  khu: [[-3.85, 3.85, 4.2], [7.68, 12.03, 2.85]],
  ewha: [[-3.15, 3.68, 2.65]],
};

for (const [key, spans] of Object.entries(clearances)) {
  const id = 'uni-' + key + '-gate';
  const entries = (config.meta || config).filter(m => m.id === id);
  assert.equal(entries.length, 1, id + ' must have exactly one placement');
  const { glb, coll } = entries[0];
  assert.equal(glb, 'models/heroes/' + id + '.glb');
  const bytes = fs.readFileSync(new URL('../public/' + glb, import.meta.url));
  const root = (await io.readBinary(bytes)).getRoot();
  assert.equal(root.listTextures().length, 0, id + ' must use baked vertex colours');
  assert.equal(root.listAnimations().length, 0, id + ' must stay static');
  assert.ok(coll?.length >= 2, id + ' needs pier footprints');
  for (const [l, r] of spans) {
    for (const [a, b] of coll) assert.ok(a >= r || b <= l, id + ' footprint blocks opening');
  }

  let draws = 0, tris = 0, lettering = 0, lamps = 0;
  for (const node of root.listNodes()) {
    const matrix = node.getWorldMatrix();
    for (const primitive of node.getMesh()?.listPrimitives() || []) {
      draws++;
      assert.ok(primitive.getAttribute('COLOR_0'), id + ' missing vertex colours');
      const material = primitive.getMaterial();
      const unlitAtNoon = material.getName().startsWith('Night_Glow_');
      if (unlitAtNoon) assert.ok(material.getEmissiveFactor()[0] > .1, id + ' missing night emission');
      const positions = primitive.getAttribute('POSITION');
      // Meshopt stores translations and scales on the nodes, not in POSITION.
      const points = Array.from({ length: positions.getCount() }, (_, i) => {
        const [x, y, z] = positions.getElement(i, []);
        return [0, 1].map(j => x*matrix[j] + y*matrix[4+j] + z*matrix[8+j] + matrix[12+j]);
      });
      const indices = primitive.getIndices().getArray();
      tris += indices.length/3;
      if (material.getName() === 'Night_Glow_Plaque') lettering += indices.length / 3;
      if (material.getName() === 'Night_Glow_Lanterns') lamps += indices.length / 3;
      for (let i = 0; i < indices.length; i += 3) {
        const [[a, u], [b, v], [c, w]] = [0, 1, 2].map(k => points[indices[i+k]]);
        for (const [l, r, h] of spans) {
          // Reject even a single solid panel spanning an otherwise empty
          // passage. Testing only vertices misses geometry across the gap.
          assert.ok(Math.max(a, b, c) <= l || Math.min(a, b, c) >= r || Math.min(u, v, w) >= h,
            id + ' geometry crosses a protected opening');
        }
      }
    }
  }
  assert.ok(draws <= 5, id + ' exceeds the near-field draw budget');
  assert.ok(lettering > 100 && lamps > 0, id + ' missing lettering or lamp geometry');
  console.log(id, { draws, tris, bytes: bytes.length, openings: spans.length });
}
