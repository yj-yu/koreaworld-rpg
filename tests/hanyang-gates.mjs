// node tests/hanyang-gates.mjs
// Compare the delivered geometry with the same local frame and walkways the
// game uses in buildHanyangGateFootprints, including the east gate's turn.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { checkGlbStats, inspectGlb, summary } from '../public/contribute/asset-checks.mjs';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const { meta, specs } = JSON.parse(read('data/landmarks-meta.json'));
const loader = new GLTFLoader().register(() => ({
  name: 'SkipImageDecode', loadTexture: async () => new Texture(),
}));

for (const id of ['sungnyemun', 'heunginjimun']) {
  const gate = meta.find(m => m.id === id), FAR = 12;
  const spec = specs.HANYANG_GATE_SPECS[id];
  const { baseW, baseD, passW, passH, ry, ongseong, wings } = spec;
  assert.equal(gate.glb, 'models/heroes/' + id + '.glb');
  const bytes = read(gate.glb);
  const stats = inspectGlb(bytes);
  assert.deepEqual(checkGlbStats(stats, 'landmark', gate.glb).errors, []);
  assert.equal(stats.textures.length, 1);
  assert.ok(stats.drawCalls <= 4 && stats.tris <= 30000);
  assert.ok(stats.min[1] <= -2.49, id + ' terrain skirt');
  assert.ok(Math.abs(stats.max[1] - spec.roof2.y - spec.roof2.h) < .25, id + ' ridge height');
  const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  scene.updateMatrixWorld(true);
  const point = (x, y, z) => new Vector3(x, y, z).applyAxisAngle(new Vector3(0, 1, 0), ry);
  function hit(a, b) {
    const dir = point(...b).sub(point(...a));
    const len = dir.length();
    return new Raycaster(point(...a), dir.normalize(), 0, len).intersectObject(scene, true)[0];
  }
  for (const side of [-1, 1]) {
    const through = (x, y) => hit([x, y, side * FAR], [x, y, -side * FAR]);
    for (const x of [0, passW / 2 - .05, .05 - passW / 2]) {
      for (const y of [.4, 1.8, 2.9]) assert.ok(!through(x, y), id + ' blocked passage');
    }
    assert.ok(!through(0, passH - .06) && through(0, passH + .06), id + ' crown');
    const pier = through(side * (passW / 2 + .1), 2);
    assert.ok(pier?.object.material.emissiveMap.channel === 1, id + ' lit stone lining');
    assert.ok(Math.abs(pier.distance - (FAR - baseD / 2)) < .01);
  }
  const slab = hit([0, 1, 0], [0, 0, 0]);
  assert.ok(Math.abs(slab.point.y - .25) < .01, id + ' paving height');
  const y = spec.roof2.y - 1.58;
  const plaque = hit([0, y, 10], [0, y, 0]);
  assert.ok(plaque?.object.material.name.includes('Plaque'), id + ' sign orientation');
  if (ongseong) {
    const { r, a0, a1, segs } = ongseong;
    const radial = (angle, radius) => [radius * Math.cos(angle), 1.8, baseD / 2 + radius * Math.sin(angle)];
    for (let i = 0; i < segs; i++) {
      const angle = a0 + (a1 - a0) * (i + .5) / segs;
      const wall = hit(radial(angle, r + 1), radial(angle, r - 1));
      assert.ok(wall && wall.distance < 1.35, 'missing outer wall at segment ' + i);
    }
    assert.ok(!hit([0, 1.8, baseD / 2 + 3], [18, 1.8, baseD / 2 + 3]), 'north exit blocked');
  } else {
    for (const wing of wings) {
      const x = wing.dir * (baseW / 2 + wing.len - .4);
      assert.ok(hit([x, .7, 4], [x, .7, -5]), 'missing restored wall arm');
    }
  }
  console.log(id, summary(stats));
}
