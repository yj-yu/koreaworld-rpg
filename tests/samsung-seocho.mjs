// node tests/samsung-seocho.mjs. decoded mesh and street survey, including Seocho-daero 74-gil.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from 'three';
import '../scripts/lib/world-static.mjs';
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
// The ground outlines retain the original three footprints.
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

// World-space samples through the real rotated colliders. Flights over
// the low showroom used to hit the 206 m tower even in open air.
{
  const {createLandmarkManager} = await import('../src/landmarks/index.js');
  const {ChunkCollider} = await import('../src/streamer.js');
  const {Scene} = await import('three');
  const saved = globalThis.fetch;
  const coll = new ChunkCollider();
  let lm;
  try {
    globalThis.fetch = async () => Response.json({...json('data/landmarks-meta.json'), meta:[meta]});
    lm = createLandmarkManager({scene:new Scene(), heightAt, coll});
  } finally {
    globalThis.fetch = saved;
  }
  const item = lm.get(id);
  const at = (x,z) => new Vector3(item.x + x*c + z*s, 0, item.z + z*c - x*s);
  const blocked = (x, z, h) => !!coll.push(at(x,z), .35, item.y+h);
  for (const h of [29, 55, 137, 190]) {
    assert(!blocked(40,-33,h), 'flying above the garden at '+h);
    assert(blocked(50,17,h), 'C still blocks entry at '+h);
  }
  assert(blocked(41,-33,17), 'solid showroom');
  assert(blocked(46,-46.22,22.38), 'street-side rail');
  assert(blocked(26.56,-27.98,22.38), 'west planting');
  assert(blocked(47,-19,22.38), 'south planting');
  assert(blocked(65.37,-31.1,22.38), 'skylight');
  assert(!blocked(46,-46.22,23.5), 'room above the rail');
  let gap = 0, samples = 0;
  function path(x,z) {
    samples++;
    const p = at(x,z);
    const floor = lm.platformAt(p.x,p.z,item.y+21.9,.6);
    assert.ok(Number.isFinite(floor),'missing garden path at '+[x,z]);
    assert(!blocked(x,z,floor-item.y+.5),'blocked garden path at '+[x,z]);
    const drawn = below(x,22.13,z);
    gap = Math.max(gap,Math.abs(drawn-(floor-item.y)));
    assert.ok(gap < .012,'garden height error '+[x,z,gap]);
    assert.equal(lm.platformAt(p.x,p.z,item.y,.6),-Infinity,'no lift from the street');
  }
  // Cross the south end of the entry opening and the four lawn edges.
  // At the outer end, the hedge and skylight interrupt that straight line.
  for (const dx of [-.45,0,.45]) for (let i=0; i<=84; i++) path(40.79+dx,-44+i*.25);
  for (const dz of [-.3,0,.3]) for (let i=0; i<=115; i++) path(29.72+i*.25,-32.78+dz);
  assert(blocked(60.12,-32.78,22.38),'east hedge');
  assert(blocked(65.37,-32.78,22.38),'east skylight');
  for (let i=0; i<=193; i++) path(21.8+i*.25,-44);
  for (let i=0; i<=103; i++) path(69.45,-44+i*.25);
  lm.dispose();
  console.log('Garden,',samples,'path samples. Largest height error',gap);
}
