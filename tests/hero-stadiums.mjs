// node tests/hero-stadiums.mjs
// Stadium heroes: one draw, open bowls, and collision that follows the drawn stands.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { checkGlbStats, inspectGlb } from '../public/contribute/asset-checks.mjs';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const { meta } = JSON.parse(read('data/landmarks-meta.json'));
const loader = new GLTFLoader().register(() => ({
  name: 'SkipImageDecode', loadTexture: async () => new Texture(),
}));
const inside = (p, q) => q.reduce((s, a, i) => {
  const b = q[(i + 1) % q.length];
  return (a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0] ? !s : s;
}, false);

for (const [id, field, width, eave] of [['jamsil-stadium', .36, 240, 36], ['worldcup', 1.4, 270, 31]]) {
  const row = meta.find(m => m.id === id), bytes = read(row.glb), stats = inspectGlb(bytes);
  assert.deepEqual(checkGlbStats(stats, 'landmark', row.glb).errors, []);
  assert.ok(stats.drawCalls === 1 && stats.tris <= 15000 && row.approxDims);
  const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  scene.updateMatrixWorld(true);
  const down = (x, z) => new Raycaster(new Vector3(x, 90, z), new Vector3(0, -1, 0)).intersectObject(scene, true)[0]?.point.y;
  assert.ok(Math.abs(down(-6, 6) - field) < .06, id + ' pitch lies open to the sky');
  assert.ok(stats.max[0] - stats.min[0] >= width, id + ' mapped width');
  assert.ok(row.r >= Math.max(...[...row.coll, ...(row.plat || [])].flatMap(c => c.pts.map(p => Math.hypot(...p)))), 'platforms inside the hero radius');
  const stands = row.coll.filter(c => c.h > 20);
  assert.equal(stands.length, 24);
  assert.ok(!row.coll.some(c => inside([-6, 6], c.pts)), 'pitch is free');
  for (const { pts } of stands) {
    const x = pts.reduce((s, p) => s + p[0], 0) / 4, z = pts.reduce((s, p) => s + p[1], 0) / 4;
    assert.ok(down(x, z) > 8, 'stand above each wall');
    const out = [(pts[1][0] + pts[2][0]) / 2, (pts[1][1] + pts[2][1]) / 2];
    assert.ok(down(...out) > eave - 3, 'roof over the outer wall');
  }
  for (const { pts, h } of (row.plat || []).filter(p => p.h > 3)) {
    const x = pts[0][0] * .1 + pts[1][0] * .9, z = pts[0][1] * .1 + pts[1][1] * .9;
    const y = down(x, z);
    assert.ok(Math.abs(y - h) < .06 || y > 28, 'deck height');
  }
  console.log('[PASS]', id, stats.tris, 'triangles');
}

for (const [id, top] of [['gocheok-dome', 67.5], ['kspo-dome', 31.8]]) {
  const row = meta.find(m => m.id === id), bytes = read(row.glb), stats = inspectGlb(bytes);
  assert.deepEqual(checkGlbStats(stats, 'landmark', row.glb).errors, []);
  assert.ok(stats.drawCalls === 1 && stats.tris <= 15000 && row.approxDims);
  assert.ok(Math.abs(stats.max[1] - top) < .5, id + ' height');
  console.log('[PASS]', id, stats.tris, 'triangles');
}
