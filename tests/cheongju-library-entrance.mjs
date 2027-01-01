// node tests/cheongju-library-entrance.mjs
// The porch and its run-out sit above the changing ground. Small windows
// of the processed game terrain in dm. No pads or surveyed absolute levels.
import assert from 'node:assert/strict';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { readParts } from './lib/packed-surfaces.mjs';

const id = 'lib-cheongju-municipal';
const x0 = 46520, z0 = 105790, nx = 12, nz = 12;
const detailed=[
  656,651,648,649,648,649,649,649,650,648,642,638,
  661,659,656,655,654,654,654,653,654,650,646,644,
  666,665,663,661,660,659,659,658,656,651,651,651,
  670,670,669,667,665,664,659,660,659,657,657,657,
  673,674,673,672,670,668,663,663,666,669,669,668,
  676,676,676,675,675,674,671,670,675,679,680,682,
  677,676,676,677,678,678,677,676,681,685,690,693,
  676,676,675,678,680,682,683,686,689,692,698,702,
  673,674,675,678,681,684,687,691,694,696,701,708,
  671,672,675,678,682,685,690,694,697,699,703,711,
  669,669,675,680,679,682,691,695,698,701,705,711,
  669,669,675,680,681,684,691,696,700,704,709,712,
];
const offline=[
  639,641,643,645,647,649,651,653,655,657,659,661,
  639,641,643,645,647,649,651,653,655,657,659,661,
  639,641,643,645,647,649,651,653,655,657,659,661,
  639,641,643,645,647,649,651,653,655,657,659,661,
  639,641,643,645,647,649,651,653,655,657,659,661,
  638,640,642,644,646,648,650,652,654,657,659,661,
  638,640,642,644,646,648,650,652,654,656,658,660,
  638,640,642,644,646,648,650,652,654,656,658,660,
  638,640,642,644,646,648,650,652,654,656,658,660,
  638,640,642,644,646,648,650,652,654,656,658,660,
  638,640,642,644,646,648,650,652,654,656,658,660,
  638,640,642,644,646,648,650,652,654,656,658,660,
];
const parts = await readParts(id);
assert.equal(parts.length, 1);
assert.ok(parts[0].indices.length <= 9309*3 && parts[0].standardCount <= 1435*3);
const venue = await approach(id, x0, z0, nx, nz);
const {walk, coll, lm, world, e, probe, floor, ray, heightAt} = venue;
assert.equal(venue.site.r, 47);
assert.ok(parts[0].vertices.every(v => Math.hypot(v.x,v.z) < venue.site.r));
for (const samples of [detailed, offline, detailed]) {
  const stats = venue.load(samples, samples === detailed ? 67.12658 : 65.11647);
  function passage(u, v) {
    venue.citizen(u, v);
    const p = world(u, v), y = floor(...p);
    const npc = Math.max(heightAt(...p), lm.platformAt(...p, heightAt(...p), 2.55, true));
    assert.ok(Math.abs(npc - y) < .002, 'missing tread '+[u,v]);
    assert.ok(!coll.push({x:p[0], z:p[1]}, .35, y+.5), 'obstacle '+[u,v]);
    for (const low of [false, true]) probe(u, v, low);
  }
  // Enter from the street, repeat through the giant opening in the stone
  // screen, turn under the soffit and retrace both routes to the street.
  for (const run of [true, false]) {
    for (const u of [-2.69, -1.75, -.745]) {
      const road = [u,47.3,null], door = [u,16.68,.35];
      walk(road,door,run);
      walk(door,road,run);
    }
    const outer = [-11.45,46.31,null], arch = [-11.45,35.2], turn = [-1.75,35.2], door = [-1.75,16.68,.35];
    for (const [from,to] of [[outer,arch],[arch,turn],[turn,door]]) {
      walk(from,to,run);
      walk(to,from,run);
    }
  }
  for (const u of [-2.69,-1.75,-.745]) {
    for (let v=16.68; v<47.3; v+=.33) passage(u,v);
    for (const low of [false,true]) {
      assert.ok(Math.abs(ray(u+.217,1.9,17.11,0,0,-1,low)-1)<.11);
      assert.ok(Math.abs(ray(u,1.97,18.73,0,1,0,low)-1.47)<.07);
      assert.ok(!Number.isFinite(ray(8.94,10,13.64,0,1,0,low)), 'closed skylight');
    }
  }
  for (let x=-11.45; x<-.31; x+=.31) passage(x,35.2);
  for (let v=35.2; v<46.31; v+=.31) passage(-11.45,v);
  assert.ok(stats.peak < .04 && stats.clear > 3.04 && stats.gap < .017, JSON.stringify(stats));
  for (const [u,v] of [[-1.75,16.09], [-5.2,26], [-5.2,42], [-18.8,9.8], [2.6,32.94], [-4.25,42.42], [5.73,25.91]]) {
    const [x,z] = world(u,v);
    assert.ok(coll.push({x,z},.3,heightAt(x,z)+.5), 'missing obstacle '+[u,v]);
  }
  console.log(id,e.y,stats);
}
lm.dispose();
await checkCameras({ [id]: {
  doors: [-2.69,-1.75,-.745].map(x => [x,16.21,0,1,.35]),
  posts: [[-5.2,27,1,0,-.2],[-5.2,43,-1,0,-.35],[2.6,32.94,-1,0,-.47],[-4.25,42.42,1,0,-.75]],
  open: { roof: [.52,.74], passages: [[-6.5,35.6,-1,0,-.5],[-3.25,36.4,1,0,-.6]] },
} });
