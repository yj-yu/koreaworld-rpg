// node tests/taebaek-museum-bridge.mjs
// A measured window of final game heights (dm), before the museum cut.
// The two profiles intentionally disagree by well over 100 m.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { terracePads } from '../src/korea-stream.js';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { readParts } from './lib/packed-surfaces.mjs';

const id = 'eco-taebaek-paleozoic';
const x0 = 181820, z0 = 52280, nx = 17, nz = 18;
const detailed = [
  5519,5550,5575,5593,5603,5609,5613,5622,5636,5649,5663,5681,5694,5707,5724,5740,5744,
  5499,5525,5550,5566,5576,5581,5589,5599,5611,5625,5639,5650,5663,5677,5688,5701,5709,
  5475,5497,5517,5538,5550,5556,5568,5578,5586,5603,5619,5625,5637,5650,5656,5659,5664,
  5459,5478,5493,5511,5524,5534,5547,5559,5570,5586,5600,5605,5615,5623,5625,5623,5626,
  5446,5463,5475,5487,5501,5514,5527,5540,5552,5566,5576,5582,5588,5592,5591,5590,5595,
  5428,5442,5455,5468,5481,5495,5504,5511,5520,5532,5543,5549,5551,5551,5551,5555,5563,
  5413,5425,5436,5449,5463,5472,5475,5478,5485,5497,5510,5516,5514,5509,5510,5516,5526,
  5401,5411,5417,5427,5438,5443,5444,5445,5454,5466,5477,5481,5476,5472,5473,5477,5485,
  5390,5396,5397,5399,5404,5410,5414,5420,5427,5436,5441,5442,5440,5440,5440,5440,5444,
  5385,5382,5375,5369,5371,5380,5391,5400,5405,5409,5412,5415,5412,5411,5411,5408,5406,
  5385,5373,5360,5351,5350,5357,5369,5381,5387,5387,5390,5395,5391,5386,5386,5381,5378,
  5387,5371,5359,5351,5346,5344,5349,5361,5373,5374,5373,5375,5375,5372,5366,5363,5364,
  5399,5378,5365,5355,5346,5340,5343,5353,5363,5368,5369,5369,5367,5364,5359,5357,5361,
  5415,5390,5371,5356,5345,5341,5346,5354,5360,5367,5371,5369,5363,5360,5361,5360,5362,
  5429,5402,5378,5357,5346,5346,5353,5359,5366,5370,5369,5363,5359,5361,5366,5366,5368,
  5443,5415,5385,5363,5355,5357,5364,5370,5374,5372,5368,5363,5361,5366,5373,5377,5379,
  5452,5423,5392,5375,5370,5371,5377,5382,5381,5375,5370,5370,5370,5372,5378,5386,5391,
  5446,5421,5399,5387,5384,5385,5387,5388,5387,5380,5376,5377,5378,5378,5381,5387,5393,
];
const offline = [
  6731,6731,6731,6731,6731,6731,6730,6730,6730,6730,6730,6730,6730,6729,6729,6729,6729,
  6737,6737,6737,6737,6737,6736,6736,6736,6736,6736,6736,6736,6735,6735,6735,6735,6735,
  6743,6743,6743,6743,6742,6742,6742,6742,6742,6742,6742,6741,6741,6741,6741,6741,6741,
  6749,6749,6749,6748,6748,6748,6748,6748,6748,6748,6748,6747,6747,6747,6747,6747,6747,
  6755,6755,6754,6754,6754,6754,6754,6754,6754,6754,6753,6753,6753,6753,6753,6753,6753,
  6761,6760,6760,6760,6760,6760,6760,6760,6760,6759,6759,6759,6759,6759,6759,6759,6758,
  6767,6766,6766,6766,6766,6766,6766,6766,6765,6765,6765,6765,6765,6765,6765,6764,6764,
  6772,6772,6772,6772,6772,6772,6772,6771,6771,6771,6771,6771,6771,6771,6771,6770,6770,
  6778,6778,6778,6778,6778,6778,6777,6777,6777,6777,6777,6777,6777,6777,6776,6776,6776,
  6784,6784,6784,6784,6784,6784,6783,6783,6783,6783,6783,6783,6783,6782,6782,6782,6782,
  6790,6790,6790,6790,6790,6789,6789,6789,6789,6789,6789,6789,6788,6788,6788,6788,6788,
  6796,6796,6796,6796,6795,6795,6795,6795,6795,6795,6795,6794,6794,6794,6794,6794,6794,
  6802,6802,6802,6801,6801,6801,6801,6801,6801,6801,6800,6800,6800,6800,6800,6800,6800,
  6808,6808,6807,6807,6807,6807,6807,6807,6807,6807,6806,6806,6806,6806,6806,6806,6806,
  6814,6813,6813,6813,6813,6813,6813,6813,6813,6812,6812,6812,6812,6812,6812,6812,6811,
  6819,6819,6819,6819,6819,6819,6819,6819,6818,6818,6818,6818,6818,6818,6818,6817,6817,
  6825,6825,6825,6825,6825,6825,6825,6824,6824,6824,6824,6824,6824,6824,6823,6823,6823,
  6831,6831,6831,6831,6831,6831,6830,6830,6830,6830,6830,6830,6830,6830,6829,6829,6829,
];

const parts = await readParts(id);
assert.equal(parts.length, 1);
const [p] = parts;
assert.ok(p.indices.length <= 10900*3 && p.standardCount <= 4900*3);
const atlas = JSON.parse(readFileSync('public/data/korea-atlas.json'));
const pads = atlas.cfg.pads.filter(([x,z,k])=>x===181 && z===52 && k===4706);
assert.equal(pads.length,1);
const m = await approach(id,x0,z0,nx,nz);
const {walk,probe,site:s,world,coll,e,floor,lm} = m;
const axis = z => -38.10-.029*(z-39.5);
const plaza = s.yOff+.04, upper = s.yOff+4.6;

for (const samples of [detailed, offline, detailed]) {
  const dry = samples === offline, n = 105;
  const tile = new Float32Array(n*n), cover = new Uint8Array(n*n), missing = new Uint8Array(n*n).fill(+dry);
  const offset = i => (x0-180980)/10+i%nx+n*((z0-51980)/10+Math.floor(i/nx));
  samples.forEach((v,i)=>{ tile[offset(i)] = v/10; });
  terracePads(181,52,tile,cover,missing,pads);
  // All cuts must lie inside the measured tile window, away from the
  // approach road, and leave the coarse terrain byte-for-byte unchanged.
  const indices = new Set(samples.map((_,i)=>offset(i)));
  const [, , anchor, cuts] = pads[0];
  assert.ok(indices.has(anchor) && cuts.every(([k])=>indices.has(anchor+k)));
  const levels = samples.map((_,i)=>Math.round(tile[offset(i)]*10));
  assert.ok(levels.every((h,i)=>h<=samples[i] && (!(dry || z0+Math.floor(i/nx)*10>=52360) || h===samples[i])));
  assert.equal(levels.filter((h,i)=>h<samples[i]).length,dry?0:cuts.length);
  const stats = m.load(levels, dry?697.53:554.03);
  // Bound both the concealed cut and the visible stone at the glass wing.
  assert.ok(Math.max(...samples.map((v,i)=>v-levels[i]))<=62);
  if (!dry) assert.ok(e.y+upper-m.heightAt(...world(23.81,8.6))<1.42);
  for (const run of [false,true]) {
    for (const d of [-1.55,0,1.55]) {
      const top=[axis(32)+d,32,plaza], toe=[axis(114)+d,114,null];
      walk(toe,top,run);
      walk(top,toe,run);
    }
    const side=[.6,7.56,upper], end=[51.1,7.56,upper];
    walk(side,end,run); walk(end,side,run);
    const bend=[-38,26.33,plaza], lower=[-13.06,26.33,plaza], west=[-13.06,13.6,plaza];
    walk(bend,lower,run); walk(lower,west,run); walk(west,lower,run);
    for (const d of [-1.2,0,1.2]) {
      const foot=[.6+d,26.33,plaza], door=[.6+d,7.53,upper];
      walk(lower,foot,run); walk(foot,door,run); walk(door,foot,run);
    }
  }
  for (const low of [false,true]) {
    for (let z=31;z<=113;z+=1.19) for (const d of [-1.55,0,1.55]) probe(axis(z)+d,z,low);
    for (let x=-38;x<4;x+=.76) probe(x,26.33,low);
    for (let z=13.38;z<31;z+=.33) probe(-13.06,z,low);
    for (let i=0;i<28;i++) for (const u of [-.55,.6,1.8]) probe(u,24-(i+.5)*.55,low);
    for (let u=.4; u<51.55; u+=.29) probe(u,7.54,low);
    // Looking down beside the handrail must meet the stone cap in both LODs.
    for (const v of [9.1,14.6,20.2,23.1]) {
      const y=4.75-(v-8.6)*4.4/15.4;
      assert.ok(Math.abs(m.ray(-2.89,y+.4,v,0,-1,0,low)-.4)<.006);
    }
    // On fallback terrain the visitor can look across the east base below
    // the landing. The stringer must close against the existing foundation.
    if (dry) for (const v of [8.21,8.84,10.03]) {
      const y=m.heightAt(...world(6.5,v))-e.y-s.yOff+.27;
      assert.ok(Math.abs(m.ray(6.5,y,v,-1,0,0,low)-.62)<.005);
    }
  }
  // The bridge toe must actually meet the native relief before a
  // walker commits to the first free step past the handrails.
  for (const side of [-1.55,0,1.55]) for (const v of [109,109.31,110,113]) {
    const here=world(axis(v)+side,v);
    assert.ok(Math.abs(floor(...here)-m.heightAt(...here))<.002);
  }
  assert.ok(stats.clear>2.5 && stats.gap<.03, JSON.stringify(stats));
  for (const [u,v] of [[-13.06,13.6],[.6,7.5],[-26,26.33],[-38,26.33],[axis(51),51]]) {
    const q=world(u,v), y=floor(...q);
    assert.ok(!coll.push({x:q[0],z:q[1]},.35,y+.5));
    assert.ok(Math.abs(lm.platformAt(...q,y,1.2,true)-y)<.009);
  }
  for (const [u,v] of [[-13.06,12.78],[.6,6.77],[-15.8,16.4],[-10.4,22.6],[-2.54,17],[axis(52)+6.64,52]]) {
    const [x,z]=world(u,v);
    assert.ok(coll.push({x,z},.32,floor(x,z)+.5),'missing barrier '+[u,v]);
  }
  console.log(dry?'offline':'detail',e.y,stats);
}
lm.dispose();
await checkCameras({[id]:{
  doors:[[-13.06,12.886,0,1,plaza],[.6,6.901,0,1,upper]],
  posts:[[-15.8,16.4,0,1,plaza],[-10.4,22.6,0,1,plaza],
    [axis(48.36)-6.828,48.36,1,0,plaza-.112*(48.36-39.5)]]
}});
