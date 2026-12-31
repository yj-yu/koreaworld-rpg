// Worn asphalt, paint and pavement: the installed shader matches its patch, and the map stays neutral and seamless.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { cutPaint } from '../tools/pc/world/road-surface.mjs';
import { busLane, busWords } from '../public/structs/bus-words.js';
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
// At Seorae the shell is wider than the two lanes. Use the actual
// bounds from the road material, so the periodic wear stops at the edge.
{
  const bounds=part.color_fragment.match(/age=roadAge\(vec2\(ribbonX,al\),uvDx,uvDy,-hw\+([.\d]+),hw-([.\d]+),/);
  assert.ok(bounds);
  assert.match(reads, /if\(coarse<1\.2&&p\.x>=x0&&p\.x<=x1\)\{\s*float track=/);
  const inside=x=>x>=-4.2+Number(bounds[1]) && x<=4.2-Number(bounds[2]);
  for (const side of [-1,1]) {
    assert.ok(inside(side*.82) && inside(side*(3.7-.82)));
    assert.ok(!inside(side*(3.7+.82)) && !inside(side*(7.4-.82)));
  }
}
assert.ok(reads.indexOf('uTrace<.5') > 0 && reads.indexOf('uTrace<.5') < reads.indexOf('turn'), 'extra reads wait for uTrace');
assert.match(part.common, /if\(uTrace>\.5\)w=surfaceRead/);
assert.match(part.color_fragment, /if\(uRoadAge\*uTrace>\.5&&stRoad>\.5&&rdFw<\.014\)/);
// A 1.8 m pavement keeps clear of the guide line, and a 3 m one holds all of it.
const guide = +part.color_fragment.match(/isTac=1\.-S\(\.15-ax,\.15\+ax,abs\(cw-([\d.]+)\)\)/)[1];
assert.ok(guide - .15 > 1.8 && guide + .35 < 3, 'guide line at ' + guide);
// Words on the bus lanes: in the lane, one set about every 60 m, clear of crossings, junctions and road ends.
{
  const P = Array.from({ length: 81 }, (_, i) => [0, -3 * i]), road = { pos: [], uv: [], col: [], detail: [] };
  // A one-way carriageway of four lanes, 13 m wide, driving north (-z). Its left edge is at x = -6.5.
  for (const [i, [, z]] of P.entries()) for (const x of [6.5, 0, -6.5]) {
    road.pos.push(x, 0, z); road.uv.push(x / 5, -z / 5); road.detail.push(65 * 16 + 3); road.col.push(.3, i > 74 ? .5 : 1, 0);
  }
  const ribbon = { r: { o: 1, u: 4, w: 13 }, P, n: 3, start: 0 }, zebra = [0, -70, 0, 1, 7, 2];
  const words = busWords([ribbon], road, [zebra, null]);
  assert.ok(words.length >= 2, words.length + ' sets');
  for (const [i, [x, z, u, v]] of words.entries()) {
    assert.ok(x > -6.5 + .8 && x < -6.5 + 3.5, 'in the lane by the median: ' + x);
    assert.ok(u === 0 && v === -1 && Math.abs(z + 70) >= 14 && z < -6 && z > -223);
    if (i) assert.ok(Math.abs(z - words[i - 1][1]) >= 60);
  }
  assert.deepEqual(busWords([{ ...ribbon, r: { o: 1, w: 13 } }], road), []);
  // The PC build cuts the letters out of the mesh: about 5 m2 of paint on a 15.4 m2 rectangle, inside its edges.
  const quad = { pos: new Float32Array([-.8, 0, 0, .8, 0, 0, .8, 0, 9.6, -.8, 0, 9.6]), norm: new Float32Array(12), col: new Float32Array(12).fill(.6),
    uv: new Float32Array([-.8, 0, .8, 0, .8, 9.6, -.8, 9.6]), detail: new Float32Array(4).fill(9), idx: new Uint32Array([0, 1, 2, 0, 2, 3]) };
  const { pos, idx, detail } = cutPaint(quad);
  let area = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [...idx.slice(i, i + 3)].map(j => { assert.equal(detail[j], 3); return [pos[3 * j], pos[3 * j + 2]]; });
    area += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
  }
  assert.ok(area > 4 && area < 7, 'paint area ' + area);
  // The shader and the placement read the shared median from the same bits.
  assert.equal(busLane(65 * 16 + 1, .3, 0, 6.5), null);
}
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
// Plain asphalt skips the crack and the paint work. The skip must be wider than anything it leaves out.
{
  const glsl = readFileSync(new URL('../data/shaders/streamer-shaders/road.0.1.glsl', import.meta.url), 'utf8') + readFileSync(new URL('../data/shaders/streamer-shaders/road.1.1.glsl', import.meta.url), 'utf8');
  const skip = +glsl.match(/if\(pick<\.36\?abs\(joint\)>([\d.]+):pick<=\.78\)return r;/)[1];
  const stray = [...glsl.match(/float stray=joint(.*);/)[1].matchAll(/\+([\d.]+)\*\(trN\(/g)].reduce((sum, m) => sum + m[1] / 2, 0);
  assert.ok(stray > .1 && skip >= .33 + stray, `cracks reach ${.33 + stray} m from the seam, the skip starts at ${skip}`);
  assert.ok(glsl.indexOf(':pick<=.78)return r;') < glsl.indexOf('float pour='), 'the skip comes before the noise it saves');
  // Studs: radius .06 m and a pixel of at most .24 m.
  assert.match(glsl, /min\(dCStud,min\(dLnStud,dEd\)\)<\.3\)[\s\S]*?rdAx\),\.03,\.24\)[\s\S]*?float sR=\.06/);
  assert.match(glsl, /abs\(laneF-nr\)\*lw<max\(\.3,\.075\+aa\)\)/);
}
console.log('[PASS] road age: shader installed once, neutral and seamless map');
