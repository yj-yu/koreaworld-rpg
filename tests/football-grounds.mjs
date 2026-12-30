// Check the shipped geometry, including Busan's rotation and both field offsets.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { onTrack } from '../public/grounds/laps.js';
import { validateBytes } from 'gltf-validator';
import { checkGlbStats, inspectGlb } from '../public/contribute/asset-checks.mjs';

const loader = new GLTFLoader().register(() => ({
  name: 'SkipImageDecode', loadTexture: async () => new Texture(),
}));
for (const [id, pitch, angle] of [['busan-asiad-stadium', .6, -.2216], ['ulsan-munsu-stadium', -2.3, 0]]) {
  const bytes = readFileSync('public/models/heroes/' + id + '.glb');
  const stats = inspectGlb(bytes);
  assert.deepEqual(checkGlbStats(stats, 'landmark', id).errors, []);
  const { issues } = await validateBytes(bytes);
  assert.equal(issues.numErrors + issues.numWarnings, 0, id);
  assert.ok(stats.drawCalls <= 3 && stats.tris < 16000 && bytes.length < 640 * 1024);
  assert.equal(stats.textures.length, 1);
  const { scene } = await loader.parseAsync(Uint8Array.from(bytes).buffer, '');
  scene.updateMatrixWorld(true);
  const seats = scene.getObjectByName('Seats');
  assert.ok(seats?.material.map && seats.geometry.attributes.uv.count > 1000);
  const down = (x, z) => {
    const c = Math.cos(angle), s = Math.sin(angle);
    return new Raycaster(new Vector3(x * c - z * s, pitch + 4, x * s + z * c),
      new Vector3(0, -1, 0)).intersectObject(scene, true)[0]?.point.y;
  };
  for (const sign of [-1, 1]) {
    const grass = down(1, sign * 48);
    assert.ok(Math.abs(grass - pitch) < .01, id + ' grass');
    const bar = down(0, sign * 52.5);
    assert.ok(Math.abs(bar - grass - 2.44) < .08, id + ' crossbar');
    assert.ok(down(0, sign * 47) > grass, id + ' goal area');
    if (angle) for (let lane = 1; lane <= 7; lane++) {
      const r = 36.5 + lane * 1.22;
      for (const y of [down(sign * r, 0), down(0, sign * (42.2 + r))]) {
        assert.ok(Math.abs(y - .637) < .01, 'lane boundary ' + lane);
      }
    }
  }
  if (angle) {
    for (let lane = 0; lane < 8; lane++) for (let m = 0; m < 450; m += 2) {
      const { u, v } = onTrack(m, lane, {});
      assert.ok(Math.abs(down(-v, u) - pitch) < .012, 'runner off track at ' + m);
    }
  }
  console.log(id, stats.drawCalls, stats.tris, bytes.length);
}
