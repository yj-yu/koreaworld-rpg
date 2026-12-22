// node tests/namsan-tower.mjs
// Silhouette, size and collision of two one-material heroes: N Seoul Tower and the National Assembly.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { checkGlbStats, inspectGlb } from '../public/contribute/asset-checks.mjs';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const { meta, farShapes } = JSON.parse(read('data/landmarks-meta.json'));
const loader = new GLTFLoader().register(() => ({
  name: 'SkipImageDecode', loadTexture: async () => new Texture(),
}));

async function load(id, tris) {
  const row = meta.find(m => m.id === id);
  assert.equal(row.glb, 'models/heroes/' + id + '.glb');
  assert.ok(row.approxDims && row.approxFacade, 'estimates stay flagged');
  const bytes = read(row.glb), stats = inspectGlb(bytes);
  assert.deepEqual(checkGlbStats(stats, 'landmark', row.glb).errors, []);
  assert.equal(stats.drawCalls, 1, id + ' is one draw');
  assert.ok(stats.tris <= tris);
  const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  scene.updateMatrixWorld(true);
  scene.traverse(o => o.isMesh && assert.equal(o.material.userData.receiveShadow, true, id + ' takes shadows'));
  const hit = (a, b) => {
    const p = new Vector3(...a), d = new Vector3(...b).sub(p), n = d.length();
    return new Raycaster(p, d.normalize(), 0, n).intersectObject(scene, true)[0];
  };
  return { row, stats, hit };
}

{
  const { row, stats, hit } = await load('namsan-tower', 20000);
  const cx = 2, cz = .3;
  assert.ok(Math.abs(stats.max[1] - 236.7) < .05, 'published height');
  assert.ok(stats.min[1] <= -19.9, 'foundation reaches the falling slope');
  // Outer radius at a height, from eight sides between the mullions.
  const radius = y => Math.max(...Array.from({ length: 8 }, (_, i) => {
    const a = i * Math.PI / 4 + .07, d = [Math.sin(a), Math.cos(a)];
    const h = hit([cx + 40 * d[0], y, cz + 40 * d[1]], [cx, y, cz]);
    return h ? 40 - h.distance : 0;
  }));
  assert.ok(radius(80) > 4.6 && radius(80) < 5.2, 'shaft about 10 m across');
  assert.ok(radius(113) > 12 && radius(113) < 15, 'widest storeys under 30 m across');
  assert.ok(radius(113) - radius(128) > 2, 'upper drum is set back');
  assert.ok(radius(137.5) < 3.2 && radius(180) < 3.6, 'steel mast above 135.7 m');
  // Collision follows the drawn walls, and the terrace can be stood on.
  const [plaza, , shaft] = row.coll;
  assert.ok(Math.abs(hit([20, 30, 0], [20, 0, 0]).point.y - row.plat[0].h) < .05);
  assert.ok(plaza.h < row.plat[0].h && shaft.h === 135.7);
  for (let i = 0; i < plaza.pts.length; i++) {
    const [a, b] = [plaza.pts[i], plaza.pts[(i + 1) % plaza.pts.length]];
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const o = [(b[1] - a[1]) / n * 2, (a[0] - b[0]) / n * 2];
    const p = [m[0] + o[0], 5.3, m[1] + o[1]], q = [m[0] - o[0], 5.3, m[1] - o[1]];
    assert.ok(hit(p, q) || hit(q, p), 'wall ' + i);
  }
  const [shaftFar, drumFar, mastFar] = farShapes['namsan-tower'];
  assert.ok(Math.abs(mastFar[2] + mastFar[8] - 236.7) < .01 && drumFar[2] === shaftFar[2] + shaftFar[8]);
  console.log('[PASS] N Seoul Tower', stats.tris, 'triangles');
}

{
  const { row, stats, hit } = await load('assembly', 20000);
  const ry = .6628, at = (u, y, v) => [-3.9 + u * Math.cos(ry) + v * Math.sin(ry), y, -10.5 - u * Math.sin(ry) + v * Math.cos(ry)];
  assert.ok(stats.max[1] > 70 && stats.max[1] < 75, 'dome top');
  // Eight columns stand clear of the front wall.
  let columns = 0, inside = false;
  for (let u = -76; u <= 76; u += .5) {
    const h = hit(at(u, 20, 60), at(u, 20, 48.5));
    if (h && !inside) columns++;
    inside = !!h;
  }
  assert.equal(columns, 8, 'front colonnade');
  assert.ok(Math.abs(hit(at(0, 9, 66), at(0, 0, 66)).point.y - 5) < .05, 'terrace is where the walkway is');
  assert.ok(row.plat.length >= 6 && row.coll.every(c => c.h < 5 || c.h > 40));
  console.log('[PASS] National Assembly', stats.tris, 'triangles');
}
