// The entire Haeundae frontage can be loaded at once. Verify the real
// merged meshes, including a second approach at phone quality.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../scripts/lib/world-static.mjs';
import { checkGroundPoints } from './helpers/landmark-grounds.mjs';
import { terracePads } from '../src/korea-stream.js';
import { checkApproach, checkBlock } from './lib/landmark-block.mjs';
import { heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';

const read = f => JSON.parse(readFileSync(f));
const world = read('public/data/world-static.json');
const { origin: o } = read('public/chunks/manifest.json');
const toX = lon => (lon - o.lon) * o.kx, toZ = lat => (o.lat - lat) * o.kz;
// The circles also enclose these four mapped fixtures. Check both the
// baked points and the clearance against the actual hotel outlines.
checkGroundPoints({
  keep: [['rack', 191951.5, 267455], ['map', 191952.7, 267458.4],
    ['map', 192050.7, 267513.6], ['charger', 192860.4, 266954]],
  replace: [],
});
const coast = {
  'westin-josun': [[191997, 267446], [192022, 267448], [192033, 267501]],
  'grand-josun': [[192804, 266984]],
  'paradise-busan': [[192896, 267010], [192913, 266996], [192996, 266982], [193003, 266985]],
  'pale-de-cz': [[193114, 266978]],
};
for (const [name, locations] of Object.entries(coast)) {
  const id = 'haeundae-' + name, h = world.heroLandmarks.find(t => t.id === id);
  assert.ok(h.groundsByOutline, id);
  const ex = heroLandmarkExclusion(h, toX, toZ);
  for (const p of locations) assert.ok(inHeroLandmarkExclusion(ex, ...p), id + ' duplicate at ' + p);
  for (const p of [[192831, 267022], [193147, 266937], [191834, 267380]])
    assert.ok(!inHeroLandmarkExclusion(ex, ...p), id + ' neighbouring footprint ' + p);
  if (h.h >= 60) assert.ok(h.preserveRelief, id + ' would smooth the road north of the beach');
}

const { pads } = read('scripts/regional-landmarks/bespoke/haeundae-paradise-busan.json');
for (const pad of pads) {
  assert.ok(pad.cutOnly && pad.needsDem);
  for (const [x, z, rise] of pad.nodes) {
    const shore = 192670 <= x && x <= 192990 && 267020 <= z && z <= 267060;
    const descent = 192600 <= x && x <= 192730 && (z === 267090 || z === 267080 && x >= 192640);
    assert.ok(shore || descent, 'off the promenade');
    const level = pad.level + .1 * rise;
    assert.ok(shore ? level >= 8.5 && level < 11 : level >= 7.5 && level < 9.5);
  }
}
// Check the packed atlas at the worst spike. An overview or missing DEM
// cannot use this local ceiling. Water and already low terrain stay put.
const atlas = read('public/data/korea-atlas.json').cfg.pads;
// Both the high western ridge and the isolated eastern row. Heights
// here include the two-cell border of the streamed terrain.
for (const [tx, col, high, target] of [[192, 94, 38.7, 10.4], [193, 20, 7.8, 4.9]]) {
  const peak = 8 * 105 + col;
  for (const [h, wet, offline, expected] of [[high, 0, 0, target], [3, 0, 0, 3],
    [high, 3, 0, high], [high, 0, 1, high]]) {
    const field = new Float32Array(105 * 105).fill(8), cover = new Uint8Array(field.length);
    field[peak] = h;
    cover[peak] = wet;
    terracePads(tx, 267, field, cover, new Uint8Array(field.length).fill(offline), atlas);
    assert.ok(Math.abs(field[peak] - expected) < .01);
    assert.equal(cover[peak], wet);
  }
}

const ids = [...Object.keys(coast), 'lct', 'lct-a', 'lct-b', 'lct-mall'].map(id => 'haeundae-' + id);
await checkBlock('haeundae-grand-josun', ids, { close: 52500, standard: 28500, bytes: 2650000, trees: 22 });

// The same approaches on streamed 10 m terrain (dm, X first) with
// the vector beach profile and without map tiles. Walk to the Westin
// and Grand Josun fronts, between the Paradise blocks and into the court.
for (const [name, box, from, to, ...profiles] of [
  ['westin-josun', [191990, 267430, 9, 3], [0, 59], [0, 40.35],
    [7.7221, [76,69,69,69,69,69,79,97,111,82,71,71,71,71,71,79,94,111,91,72,72,72,72,76,83,92,108]],
    [3.9592, [41,39,37,35,34,30,28,25,22,41,39,37,36,35,34,25,22,18,41,39,38,37,35,34,22,19,15]]],
  ['grand-josun', [192780, 266980, 5, 7], [0, 51], [0, 34.4],
    [10.3, [103,103,103,103,103,103,103,103,103,103,103,103,103,103,103,103,103,103,103,103,102,102,102,103,103,100,101,102,102,103,99,100,101,102,103]],
    [5.5012, [59,58,57,56,55,55,55,53,52,52,52,51,51,50,49,49,49,48,47,47,46,46,46,45,45,44,44,44,44,43,43,43,43,42,41]]],
  ['paradise-busan', [192930, 266960, 4, 10], [0, 42], [0, -31],
    [10.23, [103,103,102,102,103,103,102,102,103,103,102,102,103,103,102,102,103,103,102,102,103,103,102,102,103,103,102,102,103,103,101,101,103,103,102,102,101,101,101,100]],
    [4.6808, [57,56,56,56,53,53,53,53,51,50,50,50,48,48,48,48,46,46,46,46,45,44,44,44,43,43,43,43,42,41,41,41,40,44,44,44,36,36,36,36]]],
  ['pale-de-cz', [193100, 266960, 4, 9], [0, 52], [0, -7.2],
    [9, [90,90,90,90,90,90,90,90,90,90,90,90,90,90,90,90,90,90,90,90,87,86,86,85,84,83,82,80,79,78,76,74,70,67,64,61]],
    [4.9008, [54,54,56,54,51,51,52,51,48,48,49,48,45,46,47,46,43,44,45,44,42,42,43,42,40,41,41,41,38,39,39,39,37,37,37,37]]],
]) {
  await checkApproach('haeundae-' + name, box, from, to, profiles);
}
console.log('[PASS] Haeundae approaches, including both open passages and DEM fallback');
