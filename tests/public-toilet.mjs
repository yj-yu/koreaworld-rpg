// A solid granite plinth used to cross both doorways up to 45 cm above floor.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { parseGlbGeometries } from '../src/glb-lite.js';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url));
const bytes = read('models/public-toilet.glb');
const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
const geometries = parseGlbGeometries(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
const g = geometries['public-toilet'];
const slot = JSON.parse(read('chunks/bake-meta.json')).names.indexOf('public-toilet');
assert.ok(slot >= 0 && JSON.parse(read('chunks/bake_0_0.json')).some(r => r[0] === slot));
const mesh = new Mesh(g, new MeshBasicMaterial());
function hit(x, y, z, dx, dy, dz) {
  const ray = new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz));
  const first = ray.intersectObject(mesh)[0];
  assert.ok(first, `unclosed surface at ${x},${y},${z}`);
  return first.point;
}
for (const x of [-1.55, 1.55]) {
  for (const dx of [-.5, 0, .5]) {
    for (const y of [.05, .4, 1, 2.1]) {
      const p = hit(x + dx, y, 4, 0, 0, -1);
      assert.ok(p.z < 1.4 && p.z > 1, `blocked recess x=${p.x} y=${p.y} z=${p.z}`);
    }
    const sill = hit(x + dx, 1, 1.95, 0, -1, 0);
    assert.ok(sill.y >= 0 && sill.y < .03);
  }
  for (const side of [-1, 1]) {
    const jamb = hit(x, 1.6, 1.75, side, 0, 0);
    assert.ok(Math.abs(jamb.x - x) < .7, 'missing jamb');
  }
}
g.computeBoundingBox();
for (const [i, limit] of [3.3, 3.07, 2.3].entries()) {
  assert.ok(Math.abs(g.boundingBox.max.getComponent(i) - limit) < .001);
}
assert.ok(g.boundingBox.min.y < -.79, 'slope skirt');
assert.equal(gltf.meshes.length, 1);
assert.equal(gltf.meshes[0].primitives.length, 1);
assert.equal(gltf.materials.length, 1);
assert.ok(!gltf.textures && g.index.count / 3 <= 3000); // design-principle/static-assets: large props, standard version
assert.equal(g.attributes.color.count, g.attributes.position.count);
for (let i = 0; i < g.attributes.normal.count; i++) {
  const n = new Vector3().fromBufferAttribute(g.attributes.normal, i);
  assert.ok(Math.abs(n.length() - 1) < .001, 'degenerate normal');
}
console.log(`[PASS] public-toilet: 2 recessed entries, 1 primitive, ${g.index.count/3} tris, ${bytes.length} B`);
