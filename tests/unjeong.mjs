import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { createKoreaTiles } from '../scripts/lib/korea-tiles.mjs';
import { walls } from '../scripts/lib/leveled-kit.mjs';
import { existing, additions } from '../scripts/lib/unjeong/sites.mjs';
import { heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';
import { checkApproach, checkBlock } from './lib/landmark-block.mjs';
import { readSurfaces } from './lib/packed-surfaces.mjs';

const json = name => JSON.parse(readFileSync('public/' + name + '.json'));
const { origin } = json('chunks/manifest'), world = json('data/world-static');
const { meta } = json('data/landmarks-meta'), names = json('i18n/en');
const circles = json('data/landmark-tree-clear').circles;
const blocks = [...existing, ...additions], ids = blocks.map(s => s.id);
const towers = blocks.flatMap(s => s.units).sort((a, b) => a.number - b.number);
const tiles = createKoreaTiles('.');
const X = lon => (lon - origin.lon) * origin.kx, Z = lat => (origin.lat - lat) * origin.kz;
assert.deepEqual(towers.map(t => t.number), Array.from({ length: 13 }, (_, i) => 101 + i));
assert.deepEqual(towers.map(t => t.floors), [41, 44, 49, 49, 49, 49, 49, 49, 49, 49, 48, 49, 49]);
assert.deepEqual(towers.map(t => t.top), [133, 145, 157, 172, 172, 172, 172, 172, 172, 172, 167, 172, 172]);

for (const block of blocks) {
  const { id, units, shops, x, z } = block;
  const site = world.heroLandmarks.find(h => h.id === id), row = meta.find(m => m.id === id);
  assert.equal(site.name, block.name);
  assert.equal(names[site.name], block.title);
  assert.equal(circles.filter(c => c[3] === '지방 랜드마크 ' + site.name).length, 1);
  assert.ok(site.groundsByOutline && !!site.preserveRelief === additions.includes(block));
  const mask = heroLandmarkExclusion(site, X, Z);
  for (const t of towers)
    assert.equal(inHeroLandmarkExclusion(mask, t.x, t.z), units.includes(t), id + ' ' + t.number);
  // A block shares a material. It cannot share one solid collision box.
  assert.equal(row.coll.length, units.length + (shops ? 1 : units.filter(t =>
    t.number >= 104 && t.number <= 111 && t.number !== 107).length));
  for (const [i, t] of units.entries()) {
    const { pts, h } = row.coll[i];
    assert.equal(pts.length, 8);
    assert.ok(Math.abs(block.dem + h + 10 - t.top - t.dem) < .01);
    const near = [];
    for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1])
      tiles.loadBlds(Math.floor(t.x / 500) + dx, Math.floor(t.z / 500) + dz, (p, height) => {
        if (tiles.pip(t.x, t.z, p)) near.push(height);
      });
    assert.deepEqual(near, [t.encoded]);
  }
  if (shops) {
    const end = row.coll.at(-1);
    assert.equal(end.h, 28.2);
    // The two lines of letters sit just outside the tall glass corner.
    // Their fronts must survive the cut to the standard mesh.
    const ray = await readSurfaces(id);
    const corners = [];
    walls(end.pts, e => corners.push(e));
    const { p, len } = corners[13];
    for (const [s, y] of [[3.9715, 21.765], [-.044, 23.22]]) {
      const [u, , v] = p(len / 2 + s, y, 4);
      const [a, , c] = p(len / 2 + s, y, 3);
      for (const low of [true, false])
        assert.ok(Math.abs(ray(u, y, v, a - u, 0, c - v, low) - 2.66) < .018, id + ' lettering');
    }
  }
  for (const { pts } of row.coll) {
    for (const pt of pts) assert.ok(Math.hypot(...pt) < row.r, id + ' radius');
    tiles.around(x, z);
    walls(pts, ({ len, p }) => {
      for (let i = 0; i <= Math.ceil(len); i++) {
        const [u, , v] = p(len * i / Math.ceil(len), 0);
        assert.ok(!tiles.inRoad(x + u, z + v), id + ' on street');
      }
    });
  }
  const bytes = readFileSync('public/' + row.glb);
  const stats = inspectGlb(bytes);
  assert.equal(stats.drawCalls, 3);
  assert.deepEqual(stats.textures.map(tex => [tex.w, tex.h]), [[256, 256], [128, 256]]);
  assert.ok(Math.abs(stats.max[1] - site.h) < .025 && stats.min[1] <= -7, id);
  const { issues } = await validateBytes(bytes);
  assert.equal(issues.numErrors + issues.numWarnings, 0);
  assert.ok(!issues.messages.some(m => m.code === 'ACCESSOR_INDEX_TRIANGLE_DEGENERATE'));
}

// Entrance paths sampled on the two game surfaces. Coordinates in the
// visit frame, heights in decimetres. Include all seven shopfronts and
// the four village entrances. The lower arcade used to block Tower 110.
const paths = [
  [0,[-18760,-17900,2,3],[-25.53,-2.04],[-21.54,-2.86],[[7.4991,[73,73,75,75,77,77]]]],
  [0,[-18760,-17900,7,4],[28.86,9.93],[26.89,9.26],[[7.4991,[73,73,73,73,73,72,72,75,75,75,75,75,75,75,77,77,77,78,78,78,79,78,78,78,79,79,80,81]]]],
  [1,[-18790,-17830,3,2],[-26.19,-1.7],[-22.19,-2.52],[[7.9,[79,79,79,79,79,79]]]],
  [1,[-18780,-17830,7,4],[28.86,9.93],[26.89,9.26],[[7.9,[79,79,79,79,80,81,81,79,79,79,79,80,81,82,79,79,79,79,80,81,83,79,79,79,80,80,82,83]]]],
  [2,[-18840,-17700,2,3],[-20.97,8.11],[-17.86,5.47],[[7.6688,[75,76,77,77,78,78]]]],
  [2,[-18840,-17700,6,3],[23.89,10.68],[22.1,9.62],[[7.6688,[75,76,77,78,79,79,77,77,77,77,77,77,78,78,77,76,76,75]],[7.6688,[75,76,77,78,79,81,77,77,77,78,78,79,78,78,77,77,76,76]]]],
  [3,[-18750,-18020,2,2],[2.71,18.37],[5.13,15.09],[[7.7324,[77,78,70,70]],[7.6756,[77,77,70,69]]]],
  [3,[-18810,-18040,8,4],[-47.58,6.58],[-49.78,3.15],[[7.7324,[99,99,98,100,106,115,96,95,93,92,83,82,83,85,86,86,78,79,78,76,77,77,77,78,71,74,73,72,71,70,70,70]],[7.6756,[99,99,98,100,106,115,95,94,93,92,81,80,83,84,85,85,77,78,76,76,77,77,77,77,71,74,73,71,71,70,70,69]]]],
  [3,[-18750,-18030,8,3],[69.36,10.63],[67.89,6.82],[[7.7324,[86,86,88,91,93,95,96,99,77,78,80,81,82,84,86,89,70,70,71,71,72,74,76,79]],[7.6756,[85,85,87,91,91,90,89,92,77,77,79,81,80,80,80,82,70,69,70,71,72,72,72,75]]]],
  [4,[-18740,-17950,3,2],[-21.1,7.8],[-17.71,5.52],[[6.2797,[60,62,61,65,64,63]]]],
  [4,[-18730,-17950,6,3],[28.86,9.93],[26.89,9.26],[[6.2797,[62,61,60,60,60,59,64,63,62,59,59,59,66,65,61,59,60,62]]]],
  [5,[-18890,-17860,3,3],[-19.39,-12.58],[-15.57,-11.14],[[7.9,[81,79,79,81,79,79,81,79,79]]]],
  [5,[-18880,-18020,5,19],[9.95,-176.51],[14.12,-167.34],[[7.9,[92,89,87,86,100,92,89,86,82,79,91,87,84,79,72,90,86,82,75,67,90,85,81,74,71,85,80,79,78,77,83,80,81,79,77,83,81,80,79,78,80,81,80,80,79,81,80,80,79,79,80,80,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79]],[7.9,[92,89,87,84,100,92,89,85,82,78,91,87,84,79,72,90,86,82,75,67,90,85,81,74,71,85,80,79,78,77,83,80,81,79,77,83,81,80,79,78,80,81,80,80,79,81,80,80,79,79,80,80,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79]]]],
  [5,[-18880,-17900,2,7],[-14.7,-56.53],[-8.88,-54.77],[[7.9,[79,79,79,79,79,79,79,79,79,79,79,79,79,79]]]],
  [5,[-18880,-17950,3,12],[-8.43,-109.69],[0.59,-108.61],[[7.9,[83,81,80,80,81,80,81,80,80,80,80,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79]]]],
  [5,[-18880,-17900,10,7],[66.55,-56.54],[60.86,-58.68],[[7.9,[79,79,79,79,79,78,78,77,76,75,79,79,79,79,79,79,78,78,77,76,79,79,79,79,79,79,79,78,78,78,79,79,79,79,79,79,79,79,78,78,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79]]]],
  [6,[-18920,-17610,3,3],[-23.76,-13.71],[-21.09,-10.63],[[8.7526,[86,84,82,87,86,84,91,90,89]],[8.7526,[85,84,82,86,86,84,89,90,89]]]],
  [6,[-18910,-17650,5,7],[14.18,-53.48],[17.29,-56.12],[[8.7526,[79,80,79,79,79,76,80,79,79,79,82,80,80,80,80,83,81,80,80,80,84,82,81,81,81,86,84,83,82,82,90,89,87,85,83]],[8.7526,[79,80,79,79,79,76,80,79,79,79,82,80,80,80,80,83,81,80,80,80,84,82,81,81,81,86,84,83,82,82,90,89,87,85,84]]]],
  [6,[-18960,-17600,7,10],[-64.56,74.85],[-61.45,72.21],[[8.7526,[95,90,89,88,87,86,84,90,90,89,92,91,90,89,85,90,90,90,99,96,97,80,86,91,95,102,112,101,79,81,91,103,109,111,111,85,85,93,104,111,111,110,93,91,94,104,107,107,108,94,96,99,107,101,100,101,96,99,115,107,100,99,100,96,97,97,107,103,101,100]],[8.7526,[95,90,89,88,86,86,84,90,90,89,92,89,90,89,85,90,90,90,99,96,97,80,86,91,95,102,112,101,79,81,91,103,109,111,111,85,85,93,104,111,111,110,92,90,92,104,107,107,108,93,93,96,107,101,100,101,94,95,115,107,100,99,100,94,93,93,107,103,101,100]]]],
  [6,[-18910,-17600,6,4],[23.89,10.68],[22.1,9.62],[[8.7526,[86,84,83,82,82,82,90,89,87,85,83,83,96,97,94,90,88,86,112,101,97,95,94,92]],[8.7526,[86,84,83,82,82,82,90,89,87,85,84,84,96,97,94,91,90,90,112,101,97,96,96,97]]]],
  [6,[-18910,-17650,10,7],[58.89,-53.32],[57.1,-54.38],[[8.7526,[79,80,79,79,79,79,78,78,76,74,76,80,79,79,79,79,78,78,76,73,82,80,80,80,80,80,79,79,77,76,83,81,80,80,80,80,80,80,79,77,84,82,81,81,81,81,81,81,81,80,86,84,83,82,82,82,82,82,83,83,90,89,87,85,83,83,83,83,84,85]],[8.7526,[79,80,79,79,79,79,78,78,76,74,76,80,79,79,79,79,78,78,76,73,82,80,80,80,80,80,79,79,79,77,83,81,80,80,80,80,81,82,83,157,84,82,81,81,81,81,82,85,157,157,86,84,83,82,82,82,85,89,157,146,90,89,87,85,84,84,88,93,157,141]]]],
  [6,[-18920,-17600,3,10],[-20.11,75.68],[-21.9,74.62],[[8.7526,[87,86,84,91,90,89,99,96,97,102,112,101,109,111,111,111,111,110,107,107,108,101,100,101,100,99,100,103,101,100]],[8.7526,[86,86,84,89,90,89,99,96,97,102,112,101,109,111,111,111,111,110,107,107,108,101,100,101,100,99,100,103,101,100]]]],
  [7,[-18920,-17660,2,3],[5.04,25.13],[5,21.05],[[8.1767,[84,82,83,79,80,76]]]],
  [7,[-18940,-17660,4,9],[-18.75,88.53],[-18.8,84.45],[[8.1767,[90,87,84,82,91,87,83,79,91,88,80,76,91,88,84,82,90,88,85,83,89,87,86,84,89,88,87,86,89,92,91,90,90,90,99,96]],[8.1767,[90,87,84,82,90,87,83,79,90,87,80,76,90,87,84,82,90,87,85,83,89,87,85,84,89,88,86,86,89,92,89,90,90,90,99,96]]]],
];
assert.equal(paths.length, 24);
for (const [i, box, from, to, profiles] of paths) {
  for (const [ground] of profiles)
    assert.ok(Math.abs(world.landmarkDemY[ids[i]] - ground) < .04, ids[i]);
  await checkApproach(ids[i], box, from, to, profiles);
}
await checkBlock(ids[0], ids, { close: 54000, standard: 19000, bytes: 2600000, trees: 0 });
console.log('[PASS] 13 Unjeong towers, village, seven arcades, 24 approaches');
