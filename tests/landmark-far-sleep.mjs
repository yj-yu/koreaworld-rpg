// Far silhouettes sleep between frames (src/landmarks/index.js update). On a long walk with a turning camera
// each one must still show exactly when its own sphere is in view and in range, and the draw list must follow.
import assert from 'node:assert/strict';
import { Frustum, Matrix4, PerspectiveCamera, Scene, Sphere, Vector3 } from 'three';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import '../scripts/lib/world-static.mjs';

const restore = localLandmarkFiles(), files = globalThis.fetch, warn = console.warn;
globalThis.fetch = u => String(u.url ?? u).endsWith('.glb') ? new Promise(() => {}) : files(u); // models never arrive
console.warn = () => {};
try {
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  let scale = .6;
  const scene = new Scene(), lm = createLandmarkManager({ scene, focus: { x: 4300, z: 7500 }, heightAt: () => 30, nearScale: () => scale });
  const far = lm.entries.filter(e => e.farMesh), batch = scene.getObjectByName('lm-far-batch');
  const cam = new PerspectiveCamera(60, 2, .1, 30000), frustum = new Frustum(), m = new Matrix4(), ball = new Sphere(new Vector3());
  let shown = 0, hidden = 0;
  // Include quality switches and jumps away and back within a single frame.
  const jumps = [[150000,210000], [150001,210001], [600,300], [600,300], [4300,7500], [4300,7500]];
  for (let n = 0; n < 900 + jumps.length; n++) {
    if (n === 903) scale = 1;
    if (n === 905) scale = .6;
    // on foot, by car and in jumps, out past the 24 km range of the silhouettes
    const leg = Math.floor(n / 300);
    const [x, z] = jumps[n - 900] ?? [
      [4300, 600, 0][leg] + n % 300 * [.2, 15, 0][leg],
      [7500, 300, 15000][leg] + n % 300 * [0, 0, 60][leg],
    ];
    cam.position.set(x, 32, z); cam.rotation.set(0, n * .13, 0); cam.updateMatrixWorld();
    lm.update({ x, y: 30, z }, cam, n / 30);
    batch.onBeforeRender();
    frustum.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const list = [];
    far.forEach((e, i) => {
      ball.center.set(e.x, e.y + e.h * .5, e.z); ball.radius = e.boundR;
      const want = (e.x - x) ** 2 + (e.z - z) ** 2 < e.farRadius ** 2 && frustum.intersectsSphere(ball);
      assert.equal(e.farMesh.visible, want, `${e.id} at step ${n}`);
      if (want) { list.push(i); shown++; } else hidden++;
      const place = batch._matricesTexture.image.data.subarray(i * 16 + 12, i * 16 + 15);
      assert.deepEqual([...place], e.farMesh.position.toArray().map(Math.fround));
    });
    assert.equal(batch._multiDrawCount, list.length);
    assert.deepEqual([...batch._indirectTexture.image.data.subarray(0, list.length)], list);
  }
  assert.ok(shown > 1000 && hidden > 1000);
  lm.dispose();
  console.log('landmark-far-sleep ok', far.length, 'silhouettes');
} finally { console.warn = warn; restore(); }
