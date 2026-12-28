// Sejong visitor square. 10 m triangles, decimetres in the local grid
// [25950,118120] to [26090,118250]. No site cut or fixed-height pad.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { readParts } from './lib/packed-surfaces.mjs';

const id = 'sejong-presidential-archives';
const overview = [
  272,270,268,266,264,263,262,262,262,262,262,262,261,261,261,
  271,270,268,266,264,262,262,262,262,262,261,261,261,261,261,
  271,269,267,266,264,262,262,262,261,261,261,261,261,261,260,
  271,269,267,265,264,262,262,261,261,261,261,261,261,260,260,
  270,269,267,265,263,261,261,261,261,261,261,260,260,260,260,
  270,268,267,265,263,261,261,261,261,260,260,260,260,260,260,
  270,268,266,264,263,261,261,261,260,260,260,260,260,260,259,
  270,268,266,264,262,261,260,260,260,260,260,260,259,259,259,
  269,268,266,264,262,260,260,260,260,260,259,259,259,259,259,
  269,267,265,264,262,260,260,260,260,259,259,259,259,259,258,
  269,267,265,263,262,260,260,259,259,259,259,259,259,258,258,
  268,267,265,263,261,259,259,259,259,259,259,258,258,258,258,
  268,266,265,263,261,259,259,259,259,258,258,258,258,258,258,
  268,266,264,262,261,259,259,259,258,258,258,258,258,258,257,
];
const terrain = [
  232,231,230,231,229,226,224,222,222,222,223,230,229,230,227,
  230,230,230,232,231,228,226,223,222,221,223,223,224,225,221,
  230,230,231,234,240,230,228,225,222,221,221,222,221,222,216,
  230,230,234,239,245,248,229,225,222,220,220,221,220,221,215,
  230,231,235,241,245,246,229,224,221,219,220,220,219,220,219,
  230,231,235,240,241,240,226,222,219,222,218,219,219,226,230,
  230,231,235,240,240,229,224,224,218,216,220,218,225,235,240,
  229,229,234,236,236,228,224,219,213,213,217,220,232,238,239,
  228,228,230,231,230,225,219,213,211,212,217,221,227,233,245,
  222,223,225,226,223,222,218,212,210,212,217,220,224,232,245,
  217,218,221,223,220,220,218,214,213,215,218,218,221,231,242,
  211,212,216,219,220,221,220,219,219,219,219,220,222,229,236,
  206,209,212,215,219,223,224,221,220,220,220,220,222,228,232,
  205,208,210,213,219,225,228,224,222,220,220,220,222,228,229,
];
const parts = await readParts(id);
assert.equal(parts.length,1);
assert.ok(parts[0].indices.length/3 <= 8653 && parts[0].standardCount/3 <= 3000);

const { e, site, load, world, walk, floor, ray, probe, citizen, lm, coll } =
  await approach(id,25950,118120,15,14);
const entrance = [[-73.97,27.78],[-43.7,27.78],[-20.25,27.78],[12.67,27.78,.58],[12.67,19.57,.688]];
// Fine roof plants need actual ground beneath them. Check the coarse
// roof from just above it so the vegetation cannot hide a missing slab.
for (const {x,y,z} of parts[0].vertices) {
  if (x>22 && x<34 && z>17 && z<36 && y>7.6 && y<8.2)
    assert.ok(ray(x,7.56,z,0,-1,0,true)<.20,'floating planting '+[x,y,z]);
}
const c = Math.cos(e.ry), s = Math.sin(e.ry);
for (const [grid,center] of [[overview,26.1],[terrain,21.9745885]]) {
  const stats = load(grid,center);
  for (const run of [false,true]) {
    const pair = (p,q) => { walk(p,q,run); walk(q,p,run); };
    for (let i=1; i<entrance.length; i++) pair(entrance[i-1],entrance[i]);
    for (const v of [26.86,28.45,29.66]) pair([-55,v],[19.8,v,.58]);
    for (const u of [7.76,9.74,11.25,12.7,14.35,16.16,18.4]) pair([u,29.6,.58],[u,19.51,.688]);
    for (const v of [50.26,51.55,52.96]) pair([-32,v],[29,v,7.4]);
    pair([-30.7,27.76],[-30.7,51.55]);
    pair([-21.25,32],[-21.25,24.71]);
  }
  for (const low of [true,false]) {
    for (let i=0; i<65; i++) probe(-34.17+i,51.55,low);
    for (let i=0; i<91; i++) probe(-66.53+i,26.78,low);
    for (let i=0; i<39; i++) probe(-64.233+i,29.66,low);
    for (let i=0; i<12; i++) probe(12.75,19.36+i,low);
  }
  for (const [u,v] of [...entrance,[12.75,24.19],[-13,51.55],[-17,51.56]]) citizen(u,v);

  // The changing top of the green roof must not pull in the 7 m camera
  // arm as the player climbs the ramp, even at the joins between slices.
  for (const v of [27.78,51.55]) for (const sign of [-1,1]) {
    const camera = createWalkCamera(coll);
    for (const u of (v>40 ? [-17.75,-11.75,-4.5,3,11,19,27] : [-32,-20,-8,4,11])) {
      const [x,z] = world(u,v);
      const head = new Vector3(x,floor(x,z)+1.6,z);
      const dx = sign*Math.cos(.12), dy = Math.sin(.12);
      const eye = head.clone().addScaledVector(new Vector3(c*dx,dy,-s*dx),7);
      camera(eye,head,1/30);
      assert.ok(eye.distanceTo(head)>6.99,'short arm '+[u,v,sign,eye.distanceTo(head)]);
      for (const low of [true,false])
        assert.ok(ray(u,head.y-e.y-site.yOff,v,dx,dy,0,low)>7,'clipped arm '+[u,v,sign]);
    }
  }
  assert.ok(stats.peak<.11 && stats.clear>3.4 && stats.gap<.026,JSON.stringify(stats));
  console.log(id,center,stats);
}
lm.dispose();

await checkCameras({ [id]: {
  doors: [[12.75,18.92,0,1,.688],[9.39,18.92,0,1,.688],[16.1,18.92,0,1,.688],[22.85,18.92,0,1,.58]],
  posts: [[-11.20,33.74,0,-1,.58]],
} });
