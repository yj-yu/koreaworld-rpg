// node tests/daejeon-old-chungnam-entrance.mjs
// The porch and its run-out sit above the changing ground. Small windows
// of the processed game terrain in dm. No pads or surveyed absolute levels.
import assert from 'node:assert/strict';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { readParts } from './lib/packed-surfaces.mjs';

const id = 'daejeon-old-chungnam-office';
const x0 = 39060, z0 = 137490, nx = 10, nz = 9;
const detailed=[
  593,588,583,579,575,574,574,576,578,578,
  595,589,584,579,575,574,574,576,578,578,
  597,591,585,580,575,575,575,577,579,579,
  601,594,587,581,576,576,575,578,580,580,
  604,596,589,582,576,576,577,579,582,583,
  606,598,590,583,577,577,578,581,584,586,
  607,600,591,584,578,578,579,583,586,588,
  607,600,591,584,578,579,580,584,588,590,
  605,598,589,582,577,578,580,585,589,592,
];
const offline=[
  595,594,594,594,594,594,593,593,593,593,
  595,594,594,594,594,594,593,593,593,593,
  595,595,594,594,594,594,594,593,593,593,
  595,595,594,594,594,594,594,593,593,593,
  595,595,595,594,594,594,594,594,593,593,
  595,595,595,594,594,594,594,594,594,593,
  595,595,595,595,594,594,594,594,594,593,
  595,595,595,595,594,594,594,594,594,594,
  595,595,595,595,595,594,594,594,594,594,
];
const parts = await readParts(id);
assert.equal(parts.length, 1);
assert.ok(parts[0].indices.length <= 13414*3 && parts[0].standardCount <= 3661*3);
const venue = await approach(id, x0, z0, nx, nz);
const {walk, coll, lm, world, e, probe, floor, ray, heightAt} = venue;
assert.equal(venue.site.r, 63);
assert.ok(parts[0].vertices.every(v => Math.hypot(v.x,v.z) < venue.site.r));
for (const samples of [detailed, offline, detailed]) {
  const stats = venue.load(samples, samples === detailed ? 59.02 : 59.499);
  function passage(u, v) {
    venue.citizen(u, v);
    const p = world(u, v), y = floor(...p);
    const npc = Math.max(heightAt(...p), lm.platformAt(...p, heightAt(...p), 2.55, true));
    assert.ok(Math.abs(npc - y) < .002, 'missing tread '+[u,v]);
    assert.ok(!coll.push({x:p[0], z:p[1]}, .35, y+.5), 'obstacle '+[u,v]);
    for (const low of [false, true]) probe(u, v, low);
  }
  // From the public road and both sides of the portico reach all three
  // pairs of doors. Repeat on foot and at running speed, including exits.
  for (const run of [true, false]) {
    for (const u of [-2.3, 0, 2.3]) {
      const road = [u, 63.45, null], door = [u, 21.59, .9];
      walk(road, door, run);
      walk(door, road, run);
    }
    const left = [-22.56, 25.84, null], right = [22.56, 25.84, null];
    walk(left, right, run);
    walk(right, left, run);
  }
  for (const u of [-2.3, 0, 2.3]) {
    for (let i=0; i<4; i++) {
      const v = 23.68 - .4*i;
      assert.ok(Math.abs(floor(...world(u,v)) - e.y - .45 - .15*i) < .003);
      passage(u, v);
    }
    for (const v of [21.59, 22.07, 24.1, 25.84, 27.8, 28.92]) passage(u,v);
    for (let v=29; v<63.45; v+=.39) passage(u,v);
    for (const low of [false, true]) {
      assert.ok(Math.abs(ray(u+.21, 2.5, 22, 0, 0, -1, low)-1.08)<.065);
    }
  }
  for (let u=-22.54; u<22.56; u+=.31) passage(u,25.84);
  assert.ok(stats.peak < .151 && stats.clear > 3.33 && stats.gap < .017, JSON.stringify(stats));
  for (const [u, v] of [[0,20.97], [6.7,24.86], [16,22], [-16,22], [25.4,22.2], [-25,22.2], [5.52,29.64], [-5.52,29.64]]) {
    const [x,z] = world(u,v);
    assert.ok(coll.push({x,z}, .3, heightAt(x,z)+.5), 'missing obstacle '+[u,v]);
  }
  console.log(id, e.y, stats);
}
lm.dispose();
await checkCameras({ [id]: {
  doors: [-2.3,0,2.3].map(x => [x,21.06,0,1,.9]),
  posts: [-1,1].flatMap(s => [[s*4.64,28.4,0,1,.16125],[s*4.64,22,0,1,.3]]),
  open: { roof: [.28,.43,.56,.8] },
} });
