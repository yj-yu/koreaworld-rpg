// Mangmi's open factory square, not a second building or a ticketed interior.
// Heights are processed game samples on a 10 m grid in decimetres. The two
// terrain sources disagree by more than 43 m at the landmark origin.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { readParts } from './lib/packed-surfaces.mjs';

const live = [
  181,160,148,143,140,141,142,140,136,129,118,108,100,93,80,
  187,166,155,148,143,144,146,142,136,129,122,112,101,93,79,
  194,176,164,155,148,147,148,143,136,130,123,113,101,93,78,
  202,186,173,162,154,150,147,141,134,128,121,112,100,91,76,
  213,194,179,168,160,152,142,135,128,121,115,107,99,87,75,
  221,202,184,170,163,152,140,129,120,111,107,102,94,82,70,
  225,205,185,169,159,150,137,126,113,103,101,97,89,78,69,
  224,201,180,162,150,140,132,124,112,102,100,97,89,82,74,
  217,194,174,155,141,132,126,122,114,106,104,100,94,87,82,
  209,188,168,150,136,128,123,122,117,111,110,107,101,95,92,
  207,187,167,149,135,129,127,127,123,118,117,115,113,103,97,
  204,186,168,152,138,132,130,130,128,124,123,125,120,114,105,
  199,184,171,158,145,135,131,130,129,129,129,133,127,120,110,
  194,183,174,163,151,139,131,130,130,131,134,133,130,121,111,
  188,182,176,167,155,142,131,128,129,131,131,133,129,121,110,
  175,173,168,161,151,142,131,124,125,124,127,128,123,118,110,
  166,166,162,156,148,142,130,123,122,120,122,122,118,116,109,
  157,157,155,150,145,137,130,123,120,115,116,116,114,114,112,
  147,147,146,145,140,134,130,123,120,114,113,112,112,113,118,
];
const dry = [
  508,514,520,525,531,536,542,547,553,558,564,569,575,580,586,
  510,515,521,526,532,538,543,549,554,560,565,571,576,582,587,
  511,517,522,528,533,539,544,550,555,561,567,572,578,583,589,
  513,518,524,529,535,540,546,551,557,562,568,573,579,585,590,
  514,520,525,531,536,542,547,553,558,564,569,575,580,586,591,
  516,521,527,532,538,543,549,554,560,565,571,576,582,587,593,
  517,522,528,534,539,545,550,556,561,567,572,578,583,589,594,
  518,524,529,535,540,546,552,557,563,568,574,579,585,590,596,
  520,525,531,536,542,547,553,558,564,570,575,581,586,592,597,
  521,527,532,538,543,549,554,560,565,571,576,582,588,593,599,
  523,528,534,539,545,550,556,561,567,572,578,583,589,594,600,
  524,530,535,541,546,552,557,563,568,574,579,585,590,596,601,
  525,531,536,542,548,553,559,564,570,575,581,586,592,597,603,
  527,532,538,543,549,554,560,566,571,577,582,588,593,599,604,
  528,534,539,545,550,556,561,567,572,578,584,589,595,600,606,
  530,535,541,546,552,557,563,568,574,579,585,590,596,602,607,
  531,537,542,548,553,559,564,570,575,581,586,592,597,603,608,
  533,538,544,549,555,560,566,571,577,582,588,593,599,604,610,
  534,539,545,551,556,562,567,573,578,584,589,595,600,606,611,
];
const id = 'busan-mangmi-culture-factory';
const parts = await readParts(id);
assert.equal(parts.length, 1, 'single material');
assert.ok(parts[0].indices.length/3 <= 10388, 'close range budget');
assert.ok(parts[0].standardCount/3 <= 3900, 'distant range budget');
const a = await approach(id, 188490, 265030, 15, 19);
const { e, world, coll, load, heightAt, floor, walk, probe, citizen, ray } = a;
// Building axes are rotated into the mesh. The landmark itself has zero yaw.
assert.equal(e.ry || 0, 0);
const c = 1/Math.hypot(1,.075), s = .075*c;
const P = (u,v) => [c*u+s*v, c*v-s*u];
const door = (u,v,m,n,h) => [...P(u,v), ...P(m,n), h];
const road = [[50.65,-48.45],[31.74,-48.45],[31.74,-53.33],[11.15,-53.33],[-2.18,-53.33]];

// On the other side, skirt the lift on the garden side instead of walking
// through its formerly unregistered frame.
const garden = [[-58,-53.22],[-13,-53.22],[-13,-62.14],[-2.23,-62.14]];

function street() {
  // The end of the east hall used to face a 15 cm lip where a walker
  // turns into the passage. Bound the *grade*, not just the step height.
  let steep = 0;
  for (let i=1; i<road.length; i++) {
    const [x,z] = road[i-1], [u,v] = road[i];
    const length = Math.hypot(u-x,v-z), n = Math.ceil(length*10);
    let prev;
    for (let j=0; j<=n; j++) {
      const p = world(...P(x+(u-x)*j/n,z+(v-z)*j/n)), y = floor(...p);
      if (j) steep = Math.max(steep, Math.abs(y-prev)*n/length);
      prev = y;
    }
  }
  assert.ok(steep < .158, 'break in street access '+steep);
  return steep;
}

function stands() {
  // A low boom hits the timber backs. A high one must extend across the
  // open seats without touching the high gallery or the roof in either LOD.
  const [x,z] = world(...P(4.5,-39.35));
  const head = new Vector3(x,e.y+2.09,z);
  for (const pitch of [.12,.28,.55,.8]) {
    const eye = head.clone().addScaledVector(
      new Vector3(-s*Math.cos(pitch), Math.sin(pitch), -c*Math.cos(pitch)), 7);
    createWalkCamera(coll)(eye,head,1/30);
    const boom = eye.sub(head), len = boom.length(), d = boom.normalize();
    for (const low of [true,false]) {
      const gap = ray(x-e.x,2.09,z-e.z,d.x,d.y,d.z,low)-len;
      assert.ok(len > .4 && gap > .08, 'stand camera '+[pitch,low,len,gap]);
    }
    if (pitch > .5) assert.ok(len > 6.99,'open top');
    if (pitch < .2) assert.ok(len < 6.99,'timber stand');
  }
}

for (const [values,y] of [[dry,56.563146],[live,12.950276]]) {
  const stats = load(values,y), grade = street();
  stands();
  for (const run of [false,true]) {
    const leg = (x,z,u,v,h) => walk(P(x,z),[...P(u,v),h],run);
    for (const path of [road,garden]) for (let i=1; i<path.length; i++) {
      leg(...path[i-1],...path[i]);
      leg(...path[i],...path[i-1]);
    }
    for (const u of [-2.23,11.18]) {
      leg(u,-62.19,u,-22,.637);
      leg(u,-22,u,-62.19,null);
    }
    for (const u of [-2.92,-1.71,10.78,11.9]) {
      leg(u,-59,u,-23.66,.49);
      leg(u,-23.66,u,-59);
    }
    for (const v of [-39.58,-30.65]) {
      leg(-3.3,v,12.32,v,.49);
      leg(12.32,v,-3.3,v,.49);
    }
    for (const v of [-53.5,-58.7]) {
      leg(32.5,v,11.09,v);
      leg(11.09,v,32.5,v,null);
    }
    for (const u of [.437,8.576]) {
      leg(u,-36.71,u,-46.47,2.87);
      leg(u,-46.47,u,-36.71,.49);
    }
    for (const u of [1.4,4.7,7.76]) {
      leg(u,-40.25,u,-21.65,.637);
      leg(u,-21.65,u,-40.25,.49);
    }
  }
  for (const low of [true,false]) {
    for (const u of [.437,8.576]) for (let j=0; j<15; j++) probe(...P(u,-40.85-(j+.5)*.385),low);
    for (const u of [-2.2,11.24]) for (let j=0; j<41; j++) probe(...P(u,-62.25+j),low);
    for (const v of [-53.5,-58.7]) for (let j=0; j<21; j++) probe(...P(11.23+j,v),low);
    for (const v of [-39.58,-30.65]) for (let j=0; j<16; j++) probe(...P(-3.21+j,v),low);
    for (let j=0; j<13; j++) probe(...P(-13+j,-62.14),low);
    for (let j=0; j<20; j++) probe(...P(31.74,-48.51-j*.24),low);
  }
  for (const u of [-2.23,11.18]) for (let j=0; j<36; j++) citizen(...P(u,-58.35+j));
  for (const uv of [...road,...garden]) citizen(...P(...uv));
  for (const uv of [[4.5,-34],[4.5,-50]]) {
    const p = world(...P(...uv));
    assert.ok(floor(...p) > heightAt(...p), 'exposed square');
  }
  assert.ok(stats.peak <= .171 && stats.gap < .024 && stats.clear > 3, JSON.stringify(stats));
  console.log(id, y, 'street grade', grade, stats);
}
a.lm.dispose();
await checkCameras({ [id]: {
  doors:[door(4.5,-21.17,0,-1,.637),door(-3.825,-39.38,1,0,.49),door(12.825,-30.72,-1,0,.49)],
  posts:[door(-.63,-23.73,1,0,.49)]
} });
