// Run from the repository root. Validate the exported coordinates, including
// the quantization transform, rather than the generator's nominal dimensions.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

for (const [id, height, bottom, draws] of [
  ['yeosu-sky-tower', 67, -2.5, 4],
  ['ulsan-bridge-observatory', 63, -7, 3],
]) {
  const bytes = readFileSync('public/models/heroes/' + id + '.glb');
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '');
  scene.updateMatrixWorld(true);
  const bounds = new Box3().setFromObject(scene, true);
  assert.ok(Math.abs(bounds.max.y - height) < .02, id + ' roof');
  assert.ok(Math.abs(bounds.min.y - bottom) < .02, id + ' buried edge');
  const meshes = [];
  scene.traverse(o => {
    if (!(o instanceof Mesh)) return;
    o.material = new MeshBasicMaterial({ side: DoubleSide });
    meshes.push(o);
  });
  assert.equal(meshes.length, draws, id + ' batches');
  if (id === 'yeosu-sky-tower') {
    const sight = (x, y) => new Raycaster(new Vector3(x, y, 20), new Vector3(0, 0, -1))
      .intersectObjects(meshes, false).length;
    for (const y of [32, 41, 52]) {
      for (const x of [-1, 0, 1]) assert.equal(sight(x, y), 0, 'open slot between silos');
      for (const x of [-9.65, 9.65]) assert.ok(sight(x, y), 'silo missing');
    }
    assert.ok(sight(0, 62), 'lookout bridge');

    // Most of the top of the red band lies under the concrete, but
    // a narrow strip projects past it. Check the outer surface itself.
    function surface(label, origin, direction, distance) {
      const ray = new Raycaster(new Vector3(...origin), new Vector3(...direction).normalize());
      const hit = ray.intersectObjects(meshes, false)[0];
      assert.ok(hit && Math.abs(hit.distance - distance) < .02, label);
    }
    for (const z of [-6.73, 6.73]) surface('bridge trim', [0, 80, z], [0, -1, 0], 80 - 66.35);
    surface('lift return', [-18.51, .29, 20], [0, 0, -1], 20 - 2.58);
    surface('transom under the awning', [2.8, 4.495, 13.01], [0, -.025, -1], 5.8);
    surface('stair picket', [-11.955, 14.4, -20], [0, 0, 1], 20 - 9.66);
  }
  console.log(id, bounds.min.toArray(), bounds.max.toArray());
}
