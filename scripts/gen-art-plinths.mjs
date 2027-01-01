// Original illustrative outdoor sculpture bases, metres, +Y up, plaque faces +Z.
// Rebuild with node scripts/gen-art-plinths.mjs or compare with --check.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { Kit } from './lib/facility-props/kit.mjs';
import { glb } from './gen-facility-props.mjs';

const stone = '#b4afa5', edge = '#cac6bb', foot = '#656668', joint = '#363939';
function plaque(m, cy, z) {
  // Blank bronze field with a recessed border and four fixings.
  m.box(-.19, cy - .085, z, .19, cy + .085, z + .012, '#745131', { skip: '' });
  m.box(-.181, cy - .076, z + .012, .181, cy + .076, z + .015, '#c7a168', { skip: 'n' });
  for (const x of [-.164, .164]) for (const y of [cy - .059, cy + .059])
    m.tube([[x, y, z + .015], [x, y, z + .02]], .006, 8, '#59472d', { caps: true });
}

function square(m) {
  const course = (half, low, high, color, ch) =>
    m.box(-half, low, -half, half, high, half, color, { ch, skip: '' });
  course(.62, 0, .12, foot, .014);
  course(.55, .12, .19, stone, .01);
  course(.46, .19, .21, joint, 0);
  course(.49, .21, .91, stone, .009);
  course(.46, .91, .934, joint, 0);
  course(.54, .934, 1.04, edge, .012);
  plaque(m, .64, .49);
}

function round(m) {
  m.lathe([
    [0, 0, foot], [.82, 0, foot], [.82, .095, foot], [.805, .11, foot],
    [.71, .11, joint], [.71, .13], [.745, .13], [.745, .42, edge],
    [.725, .44, joint], [.69, .44, joint], [.69, .46], [.785, .46],
    [.785, .54, edge], [.77, .555, edge], [0, .555],
  ], 64, stone);
  // The mount meets the curved drum across the full width of the plate.
  m.box(-.19, .195, .716, .19, .365, .748, foot, { skip: '' });
  plaque(m, .28, .748);
}

for (const [shape, build] of Object.entries({ square, round })) {
  const name = 'art-plinth-' + shape, m = new Kit();
  build(m);
  m.occlude();
  const data = glb(m, name);
  const path = new URL('../public/models/' + name + '.glb', import.meta.url);
  assert.ok(m.tris <= 5000 && data.length <= 256 * 1024);
  assert.equal(Math.min(...m.P.filter((_, i) => i % 3 === 1)), 0);
  if (process.argv.includes('--check')) assert.ok(data.equals(readFileSync(path)), name);
  else writeFileSync(path, data);
  console.log(name, m.tris, 'triangles', data.length, 'bytes');
}
