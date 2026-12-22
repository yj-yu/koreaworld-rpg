// Worn asphalt, paint and pavement: the installed shader matches its patch, and the map stays neutral and seamless.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { install, installGround } from '../scripts/patches/road-age.mjs';

const shader = JSON.parse(readFileSync(new URL('../public/data/streamer-shaders.json', import.meta.url)));
assert.equal(shader.ui.pbr.filter(name => name === 'road_age').length, 1);
assert.deepEqual(install(structuredClone(shader.road)), shader.road, 'run node scripts/patches/road-age.mjs --write');
assert.deepEqual(installGround(structuredClone(shader.terrain)), shader.terrain, 'run node scripts/patches/road-age.mjs --write');
const part = Object.fromEntries(shader.road);
for (const name of ['roadAge', 'pavers', 'paintLoss']) assert.ok(part.color_fragment.includes(name + '('), name + ' is used');
// The map can be missing after a failed download, so reads outside the helpers wait for uRoadAge.
assert.match(part.color_fragment, /if\(uRoadAge>\.5\)\{[^}]*jl=/);
// Phones and Low draw the same road without the detail reads for the closest metres.
const reads = part.common.match(/RoadAge roadAge\([\s\S]*?\n\}/)[0];
assert.ok(reads.indexOf('uTrace<.5') > 0 && reads.indexOf('uTrace<.5') < reads.indexOf('turn'), 'extra reads wait for uTrace');
assert.match(part.common, /if\(uTrace>\.5\)w=surfaceRead/);
assert.match(part.color_fragment, /if\(uRoadAge\*uTrace>\.5&&stRoad>\.5&&rdFw<\.014\)/);
// A 1.8 m pavement keeps clear of the guide line, and a 3 m one holds all of it.
const guide = +part.color_fragment.match(/isTac=1\.-S\(\.15-ax,\.15\+ax,abs\(cw-([\d.]+)\)\)/)[1];
assert.ok(guide - .15 > 1.8 && guide + .35 < 3, 'guide line at ' + guide);

const { data, info } = await sharp(readFileSync(new URL('../public/textures/road_age.webp', import.meta.url))).raw().toBuffer({ resolveWithObject: true });
const n = info.width, at = (x, y, c) => data[(y * n + x) * 3 + c];
assert.deepEqual([n, info.height, info.channels], [1024, 1024, 3]);
for (const c of [0, 2]) {
  let mean = 0;
  for (let i = c; i < data.length; i += 3) mean += data[i];
  assert.ok(Math.abs(mean / (n * n) - 128) < 3, 'channel ' + c + ' does not lighten or darken a road from afar');
}
// The step across the repeat is no larger than an ordinary step between neighbours.
for (const c of [0, 1, 2]) {
  let edge = 0, inner = 0;
  for (let i = 0; i < n; i++) {
    edge += Math.abs(at(0, i, c) - at(n - 1, i, c)) + Math.abs(at(i, 0, c) - at(i, n - 1, c));
    inner += Math.abs(at(511, i, c) - at(512, i, c)) + Math.abs(at(i, 511, c) - at(i, 512, c));
  }
  assert.ok(edge < inner * 1.8 + 2 * n, 'channel ' + c + ' repeats without a seam: ' + edge / n + ' against ' + inner / n);
}
console.log('[PASS] road age: shader installed once, neutral and seamless map');
