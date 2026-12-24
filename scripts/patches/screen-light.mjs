// Opaque fragments use the spare alpha channel only during the screen pass.
// A full alpha value means no trace. Transparent cutaways keep their opacity.
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const file = new URL('../../public/data/streamer-shaders.json', import.meta.url);
const source = readFileSync(file, 'utf8'), data = JSON.parse(source);
const uniform = '\nuniform float uTrace;';
const mask = expression => `
#ifdef OPAQUE
if(uTrace>.5)gl_FragColor.a=1.-clamp(${expression},0.,.94);
#endif`;
for (const [key, expression] of Object.entries({
  road: 'rdWater*rdFresnel*(.72+.46*rdGloss)*stRoad*(1.-.7*min(1.,length(rdRing)))',
  wall: '.61*wWm*(1.-wLod)',
  shop: '.53*shG*(1.-shWell)',
  px: '.77*gWm*gPm*(1.-gLod)',
})) {
  const pairs = data[key], common = pairs[0];
  if (!common[1].includes(uniform)) common[1] = uniform + '\n' + common[1];
  const tag = 'opaque_fragment', body = mask(expression);
  const entry = pairs.find(([k]) => k === tag);
  if (entry) entry[1] = body;
  else pairs.push([tag, body]);
}
if (!data.terrain[0].includes(uniform)) data.terrain[0] = uniform + '\n' + data.terrain[0];
data.terrain[4] = mask('.61*wM*(1.-.8*seaK)');
const next = JSON.stringify(data);
if (process.argv.includes('--write')) writeFileSync(file,next);
else assert.ok(next===source,'run node scripts/patches/screen-light.mjs --write');
