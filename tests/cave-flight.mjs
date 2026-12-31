import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createFlight, roosts } from '../public/caves/bats.js';
import { roof } from '../public/caves/rock.js';
import { planRoute } from '../public/caves/route.js';

export function checkFlights(caves) {
  const material = new THREE.MeshBasicMaterial();
  for (const cave of caves) {
    if (!cave.bats) continue;
    const R = planRoute(cave);
    const { mesh, step, dispose } = createFlight(THREE, R, material);
    const { position } = mesh.geometry.attributes;
    assert.equal(position.array.byteLength, 576);
    assert(mesh.geometry.index.array.every(i => i < position.count));
    const parent = new THREE.Group();
    parent.add(mesh);
    for (const at of roosts(cave)) {
      const version = position.version;
      step(.1, at, true);
      assert(!mesh.visible);
      step(.1, at + 30, false);
      assert(!mesh.visible);
      assert.equal(position.version, version);
      // Check the nose and both wing tips through a full circuit at every roost.
      const last = Array(4).fill(at);
      for (let j = 0; j < 240; j++) {
        step(1 / 30, at, false);
        assert(mesh.visible);
        for (let i = 0; i < 4; i++) {
          for (const index of [0, 7, 8]) {
            const v = 12 * i + index;
            const [s, u] = R.find(position.getX(v), position.getZ(v), last[i], j ? 2 : 12);
            const y = position.getY(v) - R.y(s);
            assert(y > 1.7 && y < roof(R, s, u), cave.id + ' near ' + at);
            if (!index) last[i] = s;
          }
        }
      }
    }
    dispose();
    assert.equal(mesh.parent, null);
  }
  material.dispose();
}
