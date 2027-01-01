// The original ring of Wolmyeong Stadium stopped every approach to the
// pitch. Walk from both curves to the turf and back up to the covered seats.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { approach } from './lib/landmark-walk.mjs';
import { offlineGround } from './lib/offline-ground.mjs';

const id = 'gunsan-wolmyeong-stadium';
const stats = inspectGlb(readFileSync('public/models/heroes/' + id + '.glb'));
assert.equal(stats.drawCalls, 1);
assert.ok(stats.tris <= 11928 && stats.max[1] >= 32 && stats.max[1] < 32.4);
const area = [-20570, 177660, 27, 29];
const { coll, e, site, world, heightAt, load, walk, probe, citizen, floor, ray } = await approach(id, ...area);
const ground = await offlineGround(...area);
assert.ok(site.walkSlope && site.viewColl.length && site.emissiveNight > 0);
const middle = [7.04, 3.94, 1.83];
// Follow one lane between markings around both bends of the original oval.
const angle = 29.6*Math.PI/180, c = Math.cos(angle), s = Math.sin(angle);
const loop = Array.from({ length: 26 }, (_, i) => {
  const sign = i < 13 ? 1 : -1;
  const t = (i % 13)*Math.PI/12;
  const x = sign*38.7*Math.cos(t), y = sign*(42.2+38.7*Math.sin(t));
  return [middle[0]+x*c-y*s, middle[1]-x*s-y*c, middle[2]];
});
const north = [-86, -39], nwTrack = [-63, -26.6, 1.83];
const south = [9.24, 105.8], southTrack = [8.38, 87, 1.83];
const foot = [-40.8, 40.4, 1.83], box = [-53.75, 49.56, 8.066];
const porch = (x, v) => [-56.172 - .53835*x - .84272*v, 51.427 - .84272*x + .53835*v];
const segments = [[north, nwTrack], [south, southTrack], [foot, box],
  [nwTrack, middle], [middle, southTrack], [middle, foot],
  [[3.1,119], [3.3,110]], [[3.3,110], south],
  ...[-9.4, 0, 9.4].map(x => [porch(x, 10.5), [...porch(x, 1.63), -.614]])];

// Both the grass and the oval must stay available as the tile swaps.
for (const dy of [0, 13, 0]) {
  const result = load(ground.map(h => h + dy), 10.8 + dy/10);
  for (const [p, q] of segments) for (const sprint of [false, true]) {
    walk(p, q, sprint);
    walk(q, p, sprint);
  }
  if (dy) for (let i=0;i<loop.length;i++) walk(loop[i], loop[(i+1)%loop.length], true);
  for (const [p, q] of segments) {
    for (let t = 0; t <= 8; t++) {
      const x = p[0] + (q[0] - p[0])*t/8, z = p[1] + (q[1] - p[1])*t/8;
      for (const low of [false, true]) probe(x, z, low);
    }
  }
  for (const [x, z] of [north, south, [-75, -33], [9, 99], porch(0, 3.4)]) citizen(x, z);
  assert.ok(result.gap < .14 && result.clear > 2.2 && result.peak < .2, JSON.stringify(result));
  // Block yards places cars on a level plane at the centre of a stall.
  // Compare the terrain at all four corners of a 1.6 by 3.8 m footprint
  // across the three parking rows outside the southern steps.
  for (const [u,v,count] of [[-2.48,109.16,5], [8.42,110.65,4], [13.38,111.32,3]]) {
    for (let i=0;i<count;i++) {
      const x = u-.337*i, z = v+2.477*i;
      const base = heightAt(...world(x,z));
      for (const end of [-1.9,1.9]) for (const side of [-.8,.8]) {
        const ground = heightAt(...world(x+.991*end+.135*side, z+.135*end-.991*side));
        assert.ok(Math.abs(ground-base)<.12, 'uneven parking bay at '+[x,z]);
      }
    }
  }
  // The side returns and the closed entrance must block a person. Neither
  // the bridges across the tunnels nor the roof may block the route itself.
  for (const [x, z] of [[-75,-37], [6.45,97], porch(0,.8), porch(2.3,5.74)]) {
    const [u,v] = world(x,z);
    assert.ok(coll.push({x:u,z:v},.33,e.y+.22), 'missing side or post at '+[x,z]);
  }
}

// From below the bridge and from the rises nearest the viewing landing,
// turn the walking camera back into the reveals, stair faces and soffits.
let arms = 0;
for (const [x,z] of [[-73.82,-32.44], [9.24,105.8], [8.94,99.17],
  [8.96,97.21], [8.96,97.52], [9.11,101.13],
  [-43.09,42.02], [-47.66,45.4], box, porch(0,2.75), porch(-9.4,3.6)]) {
  const [u,v] = world(x,z), h = floor(u,v)+1.6;
  const head = new Vector3(u,h,v);
  for (const pitch of [.08, .56]) for (let k=0;k<12;k++) {
    const yaw = Math.PI*k/6;
    const eye = new Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
      .multiplyScalar(7).add(head);
    createWalkCamera(coll)(eye,head,1/30);
    const arm = eye.sub(head), length = arm.length();
    arm.normalize();
    for (const low of [false, true]) {
      const gap = ray(x,h-e.y,z,arm.x,arm.y,arm.z,low)-length;
      assert.ok(length >= .39 && gap>.04,'camera clipped at '+[x,z,pitch,k,length,gap]);
      arms++;
    }
  }
}
console.log('[PASS]', id, segments.length*12, 'walks, one lap,', arms, 'camera probes');
