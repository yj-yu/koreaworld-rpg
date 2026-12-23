// Inspect the compressed hotel against the actual terrain.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';

const json = file => JSON.parse(readFileSync(new URL('../public/' + file, import.meta.url)));
const id = 'lotte-hotel-jamsil', landmarks = json('data/landmarks-meta.json');
const meta = landmarks.meta.find(m => m.id === id);
const site = json('data/world-static.json').heroLandmarks.find(m => m.id === id);
const { origin } = json('chunks/manifest.json');
const x0 = (site.lon - origin.lon) * origin.kx, z0 = (origin.lat - site.lat) * origin.kz;
const base = heightAt(x0, z0), c = Math.cos(meta.ry), s = Math.sin(meta.ry);
const ground = (x, z) => heightAt(x0 + x*c + z*s, z0 + z*c - x*s) - base;
const meshes = await landmarkMeshes({ ...meta, ry: 0 }), ray = new Raycaster();
function cast(x, y, z, dx, dy, dz) {
  ray.set(new Vector3(x, y, z), new Vector3(dx, dy, dz));
  const first = ray.intersectObjects(meshes, false)[0];
  assert.ok(first, `opening at ${x},${y},${z}`);
  return first;
}

const surface = hit => hit.object.material.name.split('_')[0];
const down = (x, y, z) => cast(x, y, z, 0, -1, 0).point.y;
const near = (a, b, tolerance, what) => assert.ok(Math.abs(a - b) < tolerance, `${what}: ${a}, expected ${b}`);

// Both sides of the tower have distinct guest rooms. On the old asset the
// high block was on the ballroom and the glass was behind full luminous bands.
let lit = 0, rooms = 0;
for (const side of [1, -1]) {
  const face = (y, z) => cast(side * 11.2, y, z, -side, 0, 0);
  for (let bay = 0; bay < 12; bay++) {
    const z = 50.43 + (bay - 5.5) * 3.8;
    for (const y of [25.65, 44.94, 70.66, 96.38, 103.96]) {
      const pane = face(y, z);
      assert.ok(Math.abs(pane.point.x) > 8.5 && Math.abs(pane.point.x) < 10.5, 'narrow hotel beside the court');
      const material = surface(pane);
      assert.ok(['Bronze', 'Night'].includes(material), 'each bay has glazing');
      if (material === 'Night') lit++;
      assert.ok(face(y + 1.26, z).distance < pane.distance - .09, 'recessed pane');
      rooms++;
    }
  }
}
assert.ok(lit >= 6 && lit < rooms / 3, 'individual night windows');
near(cast(0, 83, 0, 0, 0, 1).point.z, 13.5, .46, 'north end');
near(cast(0, 83, 98, 0, 0, -1).point.z, 87.3, .46, 'south end');
near(down(0, 136, 57), 124.89, .04, 'hotel pad');
near(down(-43.72, 62, -74.48), 50.69, .04, 'department store pad');
near(down(-49.5, 61, -31), 52.53, .05, 'service room');
near(down(-5, 61, -46), 50.59, .05, 'open court');
near(down(42, 80, 56), 28.41, .36, 'arched roof');
near(down(17, 80, 56), 26.37, .24, 'oval skylight');

// A slat and the exposed deck beside it on each run of the roof grille.
// Cast below the tall ribs of the clock bay, which curve over this level.
for (const [x, z, u, v] of [
  [-23.68, -86.58, -22.96, -86.38], [-8.25, -79.73, -7.60, -79.35],
  [20.02, -53.44, 20.43, -52.81], [29.21, -34.76, 29.46, -34.05],
  [32.72, -10.90, 32.72, -10.15],
]) {
  near(down(x, 51.16, z), 50.775, .03, 'roof grille');
  near(down(u, 51.16, v), 50.30, .03, 'uncovered deck between slats');
}
near(down(31.48, 51.16, 1.63), 50.575, .03, 'folded curb behind the final east slat');
for (const [x, z] of [[-24, -55.1], [-24, -46.7], [-15.2, -33.5], [5.32, -40.7]]) {
  const y = down(x, 56, z);
  assert.ok(y > 52 && y < 53, 'low planting stays on the court beds');
}

// Recheck the glass and metal thresholds on the sloping approaches. These
// are architectural doors, not new interactive lifts or shop registrations.
let maxStep = 0, minStep = Infinity;
for (const [a, b, at] of [
  [[-58.6, -90.8], [-33.5, -90.8]], [[1, -76], [15.5, -63]], [[34.2, -25], [34.2, 3.2]],
  [[25.2, 3.6], [55.8, 36.4]], [[55.8, 36.4], [55.8, 91.6], 14.12],
  [[55.8, 36.4], [55.8, 91.6], 30.25], [[55.8, 91.6], [37.5, 106.45]],
]) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
  const nx = dz / l, nz = -dx / l;
  for (const d of [-1.28, -.79, .79, 1.28]) {
    const u = (at ?? l / 2) + d, x = a[0] - nz*u, z = a[1] + nx*u;
    const terrain = ground(x + .37*nx, z + .37*nz);
    const sill = down(x + nx*.02, terrain + .44, z + nz*.02);
    const step = sill - terrain;
    minStep = Math.min(minStep, step);
    maxStep = Math.max(maxStep, step);
    assert.ok(step > .005 && step < .20, `threshold at ${x},${z}, step ${step}`);
    const p = cast(x + nx, terrain + 1.62, z + nz, -nx, 0, -nz);
    assert.equal(surface(p), 'Bronze');
    near(p.distance, 1.13, .018, 'door glazing');
  }
}

// Every path across the drop-off passes under a real soffit. Test from
// below as well as above, since an inverted sheet disappears from the road.
for (const z of [38.83, 42.3, 45.5, 50.23, 56.14, 60.35, 62.34]) {
  for (const x of [56.97, 58.5, 61.6, 64.3]) {
    const floor = ground(x, z), cover = cast(x, floor + 1.7, z, 0, 1, 0);
    const roof = down(x, 10, z);
    assert.ok(cover.point.y - floor > 6.5 && cover.point.y < 9 && roof > cover.point.y + .3,
      'clearance below the curved shelter');
  }
}
let triangles = 0, high = 0;
for (const mesh of meshes) {
  const { index, attributes: { position, normal } } = mesh.geometry;
  triangles += index.count / 3;
  const v = i => new Vector3().fromBufferAttribute(position, index.getX(i)).applyMatrix4(mesh.matrixWorld);
  for (let i = 0; i < index.count; i += 3) {
    const a = v(i), b = v(i+1), p = v(i+2);
    high = Math.max(high, a.y, b.y, p.y);
    const n = new Vector3().fromBufferAttribute(normal, index.getX(i)).transformDirection(mesh.matrixWorld);
    assert.ok(b.sub(a).cross(p.sub(a)).normalize().dot(n) > .98, 'winding and authored face normal');
  }
}
assert.equal(meshes.length, 6);
assert.ok(triangles <= 12000);
near(high, site.h, .03, 'height');
console.log('Jamsil hotel', { rooms, lit, minStep, maxStep, triangles });
