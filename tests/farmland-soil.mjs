// Farmland (land cover 11) is soil or green in the terrain shader, never paving, in every colour groundMottle gives it. Other ground keeps its reading.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COVER_COL, groundMottle } from '../src/chunk-format.js';

const glsl = readFileSync('data/shaders/streamer-shaders/terrain.1.glsl', 'utf8');
/** The numbers of the rule as the shader holds them, so that the test follows the source */
const rule = glsl.match(/tFld=S\(([\d.]+),([\d.]+),vColor\.g\/max\(vColor\.b,\.001\)\)\*S\(([\d.]+),([\d.]+),vColor\.r\/max\(vColor\.b,\.001\)\)/);
assert(rule, 'the farmland rule is in terrain.1.glsl');
assert(glsl.includes('tFd=max(clamp((vColor.r-vColor.b-.12)*7.,0.,1.),tFld)*(1.-tG)*(1.-w0)'), 'farmland counts as soil');
assert.equal(glsl.match(/tU=\(1\.-tG\)\*\(1\.-w0\)\*\(1\.-tFd\)\*\(1\.-tFld\)/g)?.length, 3, 'all places that weigh paving leave farmland out');
const [g0, g1, r0, r1] = rule.slice(1).map(Number);

const clamp = v => Math.max(0, Math.min(1, v));
const S = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Shares of green, soil and paving the shader reads from a ground colour */
function read([r, g, b]) {
  const water = S(.004, .078, b - Math.max(r, g));
  const green = clamp((g - Math.max(r, b)) * 9);
  const field = S(g0, g1, g / Math.max(b, .001)) * S(r0, r1, r / Math.max(b, .001));
  const soil = Math.max(clamp((r - b - .12) * 7), field) * (1 - green) * (1 - water);
  return { field, green, soil, paving: (1 - green) * (1 - water) * (1 - soil) * (1 - field) };
}

let worst = 0;
let brown = 0;
let n = 0;
for (let x = -9000; x < 9000; x += 37) {
  for (let z = 150000; z < 152000; z += 41) {
    const c = [...COVER_COL[11]];
    groundMottle(11, x, z, c);
    const s = read(c);
    worst = Math.max(worst, s.paving);
    if (s.soil > .5) brown++;
    n++;
  }
}
assert(worst < .08, `paving on a field: ${worst.toFixed(2)}`);
assert(brown / n > .15 && brown / n < .9, `soil on ${(brown / n * 100).toFixed(0)} % of the fields: a patchwork`);

// the rule catches nothing else
COVER_COL.forEach((colour, cover) => {
  if (cover === 11) return;
  for (let k = 0; k < 40; k++) {
    const c = [...colour];
    groundMottle(cover, k * 53, k * 91, c);
    assert(read(c).field < .02, `cover ${cover} read as farmland`);
  }
});
assert(read(COVER_COL[14]).paving > .9, 'a car park stays asphalt');
console.log(`[OK] fields are soil or green, at most ${(worst * 100).toFixed(0)} % paving; soil on ${(brown / n * 100).toFixed(0)} %`);
