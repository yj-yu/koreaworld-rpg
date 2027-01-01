// The mapped station replaces one Korea tile building. Its two covered
// approaches must stay open even though the station itself is closed.
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { Box3, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { checkManifest } from '../scripts/validate-assets.mjs';
import { SEOUL_ORIGIN as o, heroLandmarkExclusion, overlapsHeroLandmark } from '../src/districts.js';

const id = 'gyeongju-old-bulguksa-station';
const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
const world = JSON.parse(read('data/world-static.json'));
const meta = JSON.parse(read('data/landmarks-meta.json')).meta.find(e => e.id === id);
const hero = world.heroLandmarks.find(e => e.id === id);
assert.ok(meta?.glb && hero?.kr && hero.est && meta.approxDims, 'keep the local model and estimated registration');
assert.ok(Math.abs(world.landmarkDemY[id] - 96.46) < .2, 'station center DEM');
const ex = heroLandmarkExclusion(hero, lon => (lon-o.lon)*o.kx, lat => (o.lat-lat)*o.kz);
const buildings = JSON.parse(execFileSync(process.execPath, [
  fileURLToPath(new URL('../scripts/palaces/dump-korea-buildings.mjs', import.meta.url)),
  ...[ex.x-60, ex.z-60, ex.x+60, ex.z+60].map(String)
]));
const local = ({ pts }) => {
  const c = Math.cos(meta.ry), s = Math.sin(meta.ry);
  return Array.from({ length: pts.length/2 }, (_, i) => {
    const x = pts[i*2]-ex.x, z = pts[i*2+1]-ex.z;
    return [x*c-z*s, x*s+z*c];
  });
};
const removed = buildings.filter(({ pts }) => {
  const xs = pts.filter((_,i) => !(i%2)), zs = pts.filter((_,i) => i%2);
  const a = Math.min(...xs), b = Math.min(...zs), c = Math.max(...xs), d = Math.max(...zs);
  return overlapsHeroLandmark(ex, (a+c)/2, (b+d)/2, pts, a, b, c, d);
});
assert.equal(removed.length, 1, 'only replace the station');
const shell = local(removed[0]);
assert.equal(shell.length, 4);
assert.ok(shell.every(([x,z]) => Math.abs(Math.abs(x)-11.5) < .8 && Math.abs(Math.abs(z)-7) < .8),
  'the roof must follow the old station footprint');

const buf = read(meta.glb);
const fp = fileURLToPath(new URL('../contributions/assets/' + id + '.json', import.meta.url));
assert.deepEqual(checkManifest(fp, JSON.parse(readFileSync(fp))).errors, []);
const { scene } = await new GLTFLoader()
  .parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset+buf.byteLength), '');
scene.updateMatrixWorld();
const { min, max } = new Box3().setFromObject(scene);
const meshes = [];
scene.traverse(obj => { if (obj.isMesh) meshes.push(obj); });
assert.equal(meshes.length, 1, 'one opaque station draw');
const triangles = meshes[0].geometry.index.count / 3;
// The contribution loader requires uncompressed GLB. Retain the gain over
// the original 1,399,808 byte, 28,364 triangle model.
assert.ok(triangles < 16000 && buf.length < 1100000);
assert.ok(Math.abs(max.y-6.94) < .04 && min.y < -.45, 'raised ridge and buried foundation');
const next = buildings.map(local).find(corners => corners.some(([x,z]) => x > 12 && x < 14 && Math.abs(z) < 5));
assert.ok(next?.every(([x]) => x > max.x+.15), 'eave clears the adjacent outbuilding');

const blocked = (x,z) => meta.coll.some(([x0,x1,z0,z1]) => x>=x0 && x<=x1 && z>=z0 && z<=z1);
const ray = (x, side, height) => new Raycaster(new Vector3(x,height,side*8),
  new Vector3(0,0,-side), 0, 4).intersectObject(scene)[0]?.point;
for (const [side, pillars, entrance] of [[1,[3.36,7.92],5.45], [-1,[-9.6,-2.9,4.58],-1.5]]) {
  for (const x of pillars) {
    assert.ok(blocked(x, side*6.62));
    for (const height of [side > 0 ? -.39 : -.14, 1.20, 2.90]) {
      assert.ok(Math.abs(ray(x,side,height)?.z-side*6.82) < .09, 'post and footing meet the collision box');
    }
  }
  for (const x of [entrance-.4, entrance, entrance+.4]) {
    assert.ok(Math.abs(ray(x,side,1.6)?.z-side*5) < .15, 'clear walk under the canopy to the wall');
    assert.ok(!blocked(x,side*6.62) && blocked(x,side*4.9), 'porch open, waiting room closed');
  }
}
// A raised platform slab used to cover 40 cm of a walking avatar's legs.
for (const x of [-8,-3,3]) {
  const floor = new Raycaster(new Vector3(x,1,-6), new Vector3(0,-1,0), 0, 2).intersectObject(scene)[0].point.y;
  assert.ok(Math.abs(floor+.3) < .13, 'rear landing follows the lower platform grade');
}
console.log('Former Bulguksa station:', triangles, 'triangles,', buf.length, 'bytes, two clear approaches');
