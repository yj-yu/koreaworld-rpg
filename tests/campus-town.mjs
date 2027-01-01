import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { PNG } from 'pngjs';
import { validateBytes } from 'gltf-validator';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';
import { checkApproach, checkBlock, withApproach } from './lib/landmark-block.mjs';
import { readSurfaces } from './lib/packed-surfaces.mjs';

const ids = [
  "songdo-campustown-rise-a",
  "songdo-campustown-rise-b",
  "songdo-campustown-rise-c",
  "songdo-campustown-rise-d",
  "songdo-campustown-rise-e",
  "songdo-campustown-102-103",
  "songdo-campustown-105-106",
  "songdo-campustown-202",
  "songdo-american-town-sharp-202",
  "songdo-american-town-ipark-east",
  "songdo-american-town-ipark-south"
];
const read = key => JSON.parse(readFileSync('public/' + key + '.json'));
const { origin } = read('chunks/manifest');
const X = lon => (lon - origin.lon) * origin.kx;
const Z = lat => (origin.lat - lat) * origin.kz;
const stage = read('data/landmarks-meta'), world = read('data/world-static'), en = read('i18n/en');
const find = id => stage.meta.find(s => s.id === id);
const levels = [
  // KR centre, roof, owning model and collision index. The last
  // two pairs have independent doors, occupied levels and crowns.
  [-27606,19690,207,0,0], [-27641,19735,184,1,0],
  [-27718,19856,177,2,0], [-27850,19993,248,3,0], [-27914,20084,169,4,0],
  [-27555,19728,184,5,0], [-27504,19764,177,5,1],
  [-27540,19808,177,6,0], [-27574,19854,173,6,1],
  [-27645,19911,173,7,0], [-27741,20054,172,8,0],
  [-27791,20139,169,9,0], [-27869,20146,169,10,0],
];
const c = Math.cos(.648), s = Math.sin(.648);
const frame = (x,z) => [c*x-s*z, s*x+c*z];

for (const [i, id] of ids.entries()) {
  const sites = world.heroLandmarks.filter(t => t.id === id);
  assert.equal(sites.length, 1, id);
  const [site] = sites, geometry = find(id);
  const first = levels.find(p => p[3] === i);
  assert.equal(site.h, first[2], id);
  assert.equal(en[site.name].startsWith('Songdo '), true);
  assert.ok(site.groundsByOutline && geometry.approxDims && geometry.approxFacade);
  assert.equal(!!site.preserveRelief, i >= 5);
  assert.ok(Math.hypot(X(site.lon)-first[0], Z(site.lat)-first[1]) < .01, id);
  const bounds = heroLandmarkExclusion(site, X, Z);
  const extra = [[], [], [2,10,2,10], [2,1], [11], [2,10,0], [2,10,0], [2,10,2], [2], [], [11]];
  assert.equal(stage.skyline.walls[id].length, stage.farShapes[id].length, id);
  assert.deepEqual(stage.skyline.walls[id], [2,10,0,...extra[i]], id);
  const ray = await readSurfaces(id);
  for (const [x,z,roof,owner,index] of levels) {
    assert.equal(inHeroLandmarkExclusion(bounds,x,z), i === owner, id);
    if (i !== owner) continue;
    const lo = geometry.coll[index];
    assert.equal(lo.h, roof-10);
    const [u,v] = i === 2 ? frame(-11.64,-20.76) : i === 7 ? frame(17.03,-21.2) : [x-first[0],z-first[1]];
    const parts = stage.farShapes[id].slice(3*index, 3*index+3);
    assert.ok(Math.hypot(parts[0][1]-u,parts[0][3]-v) < .02, id);
    assert.equal(parts[2][2] + parts[2][8], roof);
    for (const far of [true,false]) {
      const gap = ray(u, roof+10, v, 0,-1,0,far);
      assert.ok(Math.abs(gap-10) < .06, id + ' roof ' + gap);
    }
  }
  for (const ring of geometry.coll)
    for (const p of ring.pts) assert.ok(Math.hypot(...p) < geometry.r, id + ' bounds');
  const file = readFileSync('public/' + geometry.glb);
  const stat = inspectGlb(file), { issues } = await validateBytes(file);
  assert.equal(issues.numErrors + issues.numWarnings, 0);
  assert.ok(stat.drawCalls === 3 && stat.tris < 5000 && file.length < 260000, id);
  assert.deepEqual(stat.textures.map(m => [m.w,m.h]), [[256,256],[128,256]]);
  if (i === 3 || i === 8) {
    const root = (await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(file)).getRoot();
    const lit = root.listMaterials().filter(m => m.getEmissiveTexture());
    assert.equal(lit.length, 2);
    const texture = lit[0].getEmissiveTexture();
    assert.equal(texture, lit[1].getEmissiveTexture());
    const { width, data } = PNG.sync.read(Buffer.from(texture.getImage()));
    const rooms = floor => {
      const row = floor - 4, x = row < 34 ? 0 : 64, y = 255 - (row % 34) * 6 - 4;
      return Array.from({ length: 64 }, (_, i) => data[4 * (y*width+x+i)]);
    };
    for (const floor of i === 3 ? [20,50] : [20]) {
      assert.ok(rooms(floor).every(v => v < 32), id + ' refuge ' + floor);
      assert.ok(rooms(floor + 1).some(v => v > 100), id + ' homes ' + (floor + 1));
    }
    if (i === 3) assert.ok(rooms(67).every(v => v > 79), id + ' lounge');
  }
}

// X moves first through each 10 m grid. Heights are in decimetres.
// Keep the two samples at 201 where the final road surface differs.
const paths = [
  [0,[-27610,19700,2,3],[-1.1,20.46],[-0.76,14.39],[[2.6,Array(6).fill(26)]]],
  [1,[-27650,19740,2,3],[-2.98,20.65],[-2.58,14.58],[[2.6,Array(6).fill(26)]]],
  [2,[-27710,19810,2,3],[14.63,-38.61],[10.96,-33.76],[[2.7681,[32,28,29,26,27,26]]]],
  [2,[-27730,19820,4,8],[-8.82,30.48],[-5.15,25.63],[[2.7681,[35,33,29,26,33,30,27,26,31,28,26,26,27,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26]]]],
  [2,[-27710,19820,5,4],[40.83,-18.82],[37.16,-13.97],[[2.7681,[29,26,26,26,26,27,26,26,26,26,26,26,26,26,26,26,26,26,26,26]]]],
  [2,[-27740,19820,5,6],[-16.01,-15.3],[14.91,8.47],[[2.7681,[38,35,33,29,26,36,33,30,27,26,34,31,28,26,26,30,27,26,26,26,28,26,26,26,26,26,26,26,26,26]]]],
  [2,[-27710,19820,5,10],[18.18,48.88],[42.93,16.19],[[2.7681,[29,26,26,26,26,27,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26]]]],
  [3,[-27870,20010,2,2],[-15.21,24.26],[-11.67,19.32],[[1.8639,[20,19,17,16]], [2.6,Array(4).fill(26)]]],
  [3,[-27870,19940,10,9],[60.83,-43.88],[57.16,-39.03],[[1.8639,[51,47,44,40,36,32,28,26,26,26,47,43,39,36,32,28,26,26,26,26,41,39,35,32,28,26,26,26,26,26,36,35,32,28,26,26,26,26,26,7,32,30,28,26,26,26,26,26,26,4,28,27,26,26,26,26,26,26,26,1,24,23,20,18,14,11,8,5,1,0,20,19,17,15,12,9,5,26,26,26,17,16,14,12,9,6,3,26,26,26]], [2.6,[51,47,44,40,36,32,28,26,26,26,47,43,39,36,32,28,26,26,26,26,41,39,35,32,28,26,26,26,26,26,36,35,32,28,26,26,26,26,26,7,32,30,28,26,26,26,26,26,26,4,28,27,26,26,26,26,26,26,26,1,26,26,26,26,26,26,26,26,26,0,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26]]]],
  [3,[-27870,19960,13,7],[90.91,-23.99],[69.18,4.71],[[1.8639,[41,39,35,32,28,26,26,26,26,26,26,26,26,36,35,32,28,26,26,26,26,26,7,26,26,26,32,30,28,26,26,26,26,26,26,4,1,26,26,28,27,26,26,26,26,26,26,26,1,0,0,26,24,23,20,18,14,11,8,5,1,0,0,0,0,20,19,17,15,12,9,5,26,26,26,26,26,26,17,16,14,12,9,6,3,26,26,26,26,26,26]], [2.6,[41,39,35,32,28,26,26,26,26,26,26,26,26,36,35,32,28,26,26,26,26,26,7,26,26,26,32,30,28,26,26,26,26,26,26,4,1,26,26,28,27,26,26,26,26,26,26,26,1,0,0,26,26,26,26,26,26,26,26,26,26,0,0,0,0,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26]]]],
  [4,[-27900,20070,3,2],[29.75,-4.65],[24.96,-8.4],[[2.6,Array(6).fill(26)]]],
  [4,[-27940,20040,7,5],[-15.79,-35.31],[-10.94,-31.64],[[2.6,Array(35).fill(26)]]],
  [5,[-27560,19740,2,2],[-2.69,21.05],[-1.77,15.04],[[2.6,Array(4).fill(26)]]],
  [5,[-27560,19740,6,5],[37.79,42.56],[43.85,43.04],[[2.6,Array(30).fill(26)]]],
  [6,[-27560,19810,3,2],[-14.86,5.53],[-8.83,6.29],[[2.6,Array(6).fill(26)]]],
  [6,[-27590,19810,6,7],[-47.96,51.6],[-42.06,53.07],[[2.6,Array(42).fill(26)]]],
  [7,[-27610,19910,2,2],[43.84,6.59],[38.99,2.92],[[2.6,Array(4).fill(26)]]],
  [7,[-27680,19910,9,4],[-25.05,18.99],[-21.38,14.14],[[2.6,Array(36).fill(26)]]],
  [7,[-27650,19860,6,7],[8.24,-42.33],[4.57,-37.48],[[2.6,Array(42).fill(26)]]],
  [7,[-27650,19900,6,5],[-1.98,-4.01],[25.49,24.31],[[2.6,Array(30).fill(26)]]],
  [8,[-27760,20060,3,3],[-13.09,17.16],[-9.46,12.28],[[2.6,Array(9).fill(26)]]],
  [8,[-27760,19990,5,9],[13.15,-59.82],[9.48,-54.97],[[2.6,[0,26,26,26,26,0,0,0,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26]]]],
  [9,[-27810,20130,3,3],[-11.04,-1.82],[-6.18,1.83],[[2.6,Array(9).fill(26)]]],
  [10,[-27890,20120,3,2],[-14.31,-21.17],[-9.55,-17.38],[[2.6,Array(6).fill(26)]]],
  [10,[-27880,20120,6,8],[37.36,38.01],[32.51,34.34],[[2.6,Array(48).fill(26)]]],
];
for (const [i, box, from, to, profiles] of paths) {
  await checkApproach(ids[i], box, from, to, profiles);
}

// The lane crossing each U has a 2.6 m road width. Walk the centre
// and push a disc as wide as the lane past both sides of the link.
// The long underpass in 203 also needs a physical ceiling at both LODs.
for (const [route, post, top] of [
  [5, [-7,-2.43], 6.39], [6, [44,15], 6.39],
  [19, [12,.48], 6.39], [9, [58,-54], 9.78],
]) {
  const [index, box, from, to, profiles] = paths[route];
  for (const [base, samples] of profiles) await withApproach(ids[index], box, ({coll, load, ray, world: absolute}) => {
    load(samples, base);
    for (let j = 0; j <= 100; j++) {
      const [u, v] = from.map((n,k) => n + (to[k] - n) * j/100);
      const [x,z] = absolute(u,v);
      assert.ok(!coll.push({x,z},1.3,base+.5), ids[index] + ' passage width');
    }
    const [u,v] = frame(...post);
    for (const far of [true,false]) {
      const hit = ray(u,1,v,0,1,0,far);
      assert.ok(Math.abs(hit+1-top)<.02, ids[index] + ' soffit ' + hit);
    }
    const [x,z] = absolute(u,v);
    assert.ok(coll.push({x,z},.26,base+top+.5), ids[index] + ' missing upper floor');
  });
}

await checkBlock(ids[0], ids, { close: 43000, standard: 18000, bytes: 2100000, trees: 0 });
console.log('[PASS] 13 Songdo towers, shopping fronts, walkways and service lanes');
