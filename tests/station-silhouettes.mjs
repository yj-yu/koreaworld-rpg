// Sample the real compressed models and their batched skyline geometry
// in the same landmark frame. A missing underside needs a ray from below.
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Vector3 } from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';

const ids = ['seoul-station', 'jongno-tower', 'wangsimni-station', 'kyobo-tower'];
const { lm } = await loadLandmarks(new ChunkCollider(), m => ids.includes(m.id), () => 0);
try {
  for (const id of ids) {
    const entry = lm.entries.find(e => e.id === id);
    const detail = await landmarkMeshes(entry);
    const { geometry, material } = entry.farMesh;
    const far = new Mesh(geometry, material);
    const c = Math.cos(entry.ry || 0), s = Math.sin(entry.ry || 0);
    const v = (x, y, z) => new Vector3(c * x + s * z, y, c * z - s * x);
    function check(origin, direction, expected, tolerance = .01) {
      const ray = new Raycaster(origin, direction);
      const nearHit = ray.intersectObjects(detail, false)[0]?.distance;
      const farHit = ray.intersectObject(far, false)[0]?.distance;
      if (expected == null) {
        assert.equal(nearHit, undefined, id + ' near gap');
        assert.equal(farHit, undefined, id + ' skyline gap');
      } else {
        assert.ok(Math.abs(nearHit - expected) < tolerance, id + ' near ' + nearHit);
        assert.ok(Math.abs(farHit - nearHit) < tolerance, id + ' skyline ' + farHit);
      }
    }
    if (id === 'seoul-station') {
      for (const x of [-105.5, -81, -60, -41, -15.5]) {
        for (const z of [36.5, 81, 123, 174, 206.5]) check(v(x, 1.65, z), v(0, 1, 0), 7.35);
      }
      check(v(-61, 1.65, 220), v(0, 1, 0), 7.45);
      check(v(-61, 1.65, 234), v(0, 1, 0));
    } else if (id === 'wangsimni-station') {
      for (const [x, z] of [[-11, -78], [21.5, -78], [-5.5, -12], [6, 52], [-26.5, 42], [-26.5, 86]]) {
        check(v(x, 1.65, z), v(0, 1, 0), 7.35);
      }
      for (const z of [-143, 111.5]) check(v(-3.5, 1.65, z), v(0, 1, 0), 6.95);
      check(v(30, 1.65, -150), v(0, 1, 0));
      check(v(0, 1.65, 135), v(0, 1, 0));
      for (const z of [78.36, 84.36, 90.36]) {
        check(v(-37.75, 1.65, z), v(0, 1, 0));
        check(v(-29, 1.65, z), v(0, 1, 0), 7.35);
      }
    } else if (id === 'kyobo-tower') {
      // The tall street slot contains a lobby and a recessed lift core.
      for (const sign of [-1, 1]) {
        const across = v(-sign, 0, 0);
        for (const [y, z, face] of [[5, 5.7, 17.7], [13, 2.7, 24.17], [65, 1.1, 7.33], [100, 1.1, 10.36]]) {
          check(v(sign * 80, y, z), across, 80 - face, .09);
        }
        check(v(sign * 80, 110, 1.1), across);
        // Look through each opening and at the masonry alongside and above.
        check(v(0, 110, sign * 80), v(0, 0, -sign));
        check(v(8, 110, sign * 80), v(0, 0, -sign), 49.05);
        check(v(0, 116, sign * 80), v(0, 0, -sign), 49.05, .07);
        check(v(0, 110, sign * 29.53), v(0, 1, 0), 5.07, .05);
        check(v(sign * 22.15, 3, 4.25), v(0, 1, 0), 7.96);
        check(v(sign * 8.5, 50, 1.1), v(0, 1, 0), 41.96);
        check(v(sign * 18, 36, 1.1), v(0, 1, 0));
      }
    } else {
      // Two edge supports, a third behind the gap, and sky between them.
      for (const [x, d] of [[-29.3, 27], [.64, 9.24], [29.54, 28.88], [-12], [12]]) {
        check(v(x, 100, -28), v(0, 0, 1), d, .35);
      }
      // From above the lower roof the oculus stays open within a solid rim.
      for (const x of [-22, -14, -9, 0, 9, 14, 22]) {
        check(v(x, 90, 1), v(0, 1, 0), Math.abs(x) < 13 ? undefined : 32);
      }
    }
  }
} finally {
  lm.dispose();
}
