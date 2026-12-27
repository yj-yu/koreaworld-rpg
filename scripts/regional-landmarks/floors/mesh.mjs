// Triangles of a finished landmark model in model metres, as the game shows them from nearby.
import { NodeIO } from '@gltf-transform/core';
import { KHRONOS_EXTENSIONS } from '@gltf-transform/extensions';

const io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS);

/** Flat list of corner coordinates, nine numbers a triangle. */
export async function trianglesOf(file) {
  const doc = await io.read(file), out = [];
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh(), m = node.getWorldMatrix();
    for (const prim of mesh?.listPrimitives() ?? []) {
      const at = prim.getAttribute('POSITION'), index = prim.getIndices(), n = index ? index.getCount() : at.getCount(), v = [];
      for (let i = 0; i < n; i++) {
        at.getElement(index ? index.getScalar(i) : i, v);
        for (let r = 0; r < 3; r++) out.push(m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r]);
      }
    }
  }
  return out;
}
