// node tests/samsung-seocho.mjs. decoded mesh and street survey, including Seocho-daero 74-gil.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';

const json = file => JSON.parse(readFileSync(new URL('../public/' + file, import.meta.url)));
const id = 'samsung-seocho';
const meta = json('data/landmarks-meta.json').meta.find(m => m.id === id);
const site = json('data/world-static.json').heroLandmarks.find(m => m.id === id);
const { origin } = json('chunks/manifest.json');
const x0 = (site.lon - origin.lon) * origin.kx, z0 = (origin.lat - site.lat) * origin.kz;
const base = heightAt(x0, z0), c = Math.cos(meta.ry), s = Math.sin(meta.ry);
const ground = (x, z) => heightAt(x0 + x*c + z*s, z0 + z*c - x*s) - base;

// Cast in local metres. Placement yaw applies to the street samples, not twice to the GLB.
const meshes = await landmarkMeshes({ ...meta, ry: 0 }), ray = new Raycaster();
function cast(x, y, z, dx, dy, dz) {
  ray.set(new Vector3(x, y, z), new Vector3(dx, dy, dz));
  const first = ray.intersectObjects(meshes, false)[0];
  assert.ok(first, `opening at ${x},${y},${z}`);
  return first;
}
const below = (x, y, z) => cast(x, y, z, 0, -1, 0).point.y;
let doors = 0, maxRise = 0, minClear = Infinity;

// Wall centre, outward normal, door pitch, sill, canopy datum, stair reach.
// These are visual approaches within the original three solid footprints.
for (const [x, z, nx, nz, pitch, floor, plinth, reach] of [
  [-39.2, 45.6, 0, -1, 48.7/24, 2.42, 2.33, 2.02],  // A
  [-28.9, -38.5, 1, 0, 2., 1.73, 1.21, 2.32],      // B
  [27.5, 23.5, -1, 0, 73.2/36, 4.25, 4.16, 7.82],  // C
  [46, -43.15, 0, -1, 49.6/24, 3.68, 3.59, 5.22],  // showroom
]) {
  const at = (u, d) => [x + nz*u + nx*d, z - nx*u + nz*d];
  // The old plinth ended behind the feet of the round entrance columns.
  const [cx, cz] = at(nz ? 2*pitch : 0, 1.6);
  const support = cast(cx, plinth - .04, cz, -nx, 0, -nz);
  assert.ok(support.distance < .45, 'unsupported column base');
  for (let j = -4; j < 4; j++) {
    const u = (j + .5)*pitch, [a, b] = at(u, .36);
    const glass = cast(a, floor + .5, b, -nx, 0, -nz);
    assert.ok(Math.abs(glass.distance - .23) < .015, 'recessed glazing');
    const [x1, z1] = at(u, 1.1);
    const lamp = cast(x1, plinth + 2.8, z1, 0, 1, 0);
    assert.ok(lamp.object.material.emissive.getHex() && lamp.distance > 1.2, 'entry downlight');
    for (const v of [u - .35, u, u + .35]) {
      const [startX, startZ] = at(v, .37);
      minClear = Math.min(minClear, floor - ground(startX, startZ));
      assert.ok(Math.abs(below(startX, floor + .08, startZ) - floor) < .015, 'landing');
      let last = floor;
      for (let d = .39; d < reach + .1; d += .10) {
        if (Math.abs(d - reach) < .015) continue;
        const [a, b] = at(v, d);
        let y = ground(a, b);
        if (d < reach) y = Math.max(y, below(a, floor + .08, b));
        maxRise = Math.max(maxRise, Math.abs(y - last));
        last = y;
      }
    }
    doors++;
  }
}
assert.ok(minClear > 0, `pavement covers a sill by ${-minClear}`);
assert.ok(maxRise < .25, `abrupt step to pavement: ${maxRise}`);

// The biggest drop on the wide showroom apron is near its west end.
const tip = below(20.88, 3.8, -48.34);
assert.ok(Math.abs(tip - ground(20.88, -48.4)) < .23, 'west stair edge');
const rail = below(21.2, 4.7, -46.31), tread = below(21.56, 4.7, -46.31);
assert.ok(rail - tread > .77 && rail - tread < 1.2, 'west handrail');

// The former blank roofs have different silhouettes within their unchanged cornices.
const west = (x, z) => below(x, 155, z);
assert.ok(west(-57.9, -26.55) > west(-57.9, -37) + .24, 'B south platform');
assert.ok(west(-62.4, -56) > west(-57.9, -26.55) + .2, 'B north bank');
const east = (x, z) => below(x, 210, z);
assert.ok(east(59, -.8) > east(59, 14) + .54, 'C north platform');
for (let i = 0; i < 7; i++) {
  const z = 18.4 + 5.66*i;
  const rim = east(61.3, z);
  assert.ok(rim > east(55.8, z) + .64, 'C south housings');
  assert.ok(rim > east(59, z) + .30, 'C recessed centre');
}
console.log({ id, doors, maxRise, minClear });
