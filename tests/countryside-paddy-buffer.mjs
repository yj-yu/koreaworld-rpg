// Check the exact float32 inputs of the rice shader through several refills.
// Slopes and changing seasons make writes to the same instance observable.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { dryStand } from '../public/countryside/dryfield/look.js';
import { BARLEY, GRASS, RICE } from '../public/countryside/paddy/calendar.js';
import { encode } from '../public/countryside/paddy/blocks.js';
import { standsOf } from '../public/countryside/paddy/look.js';
import { plantMesh, writePlants } from '../public/countryside/paddy/plants.js';
import { MOST, plantsNear } from '../public/countryside/paddy/rows.js';

const { mesh } = plantMesh(THREE);
const { aTint, aKind } = mesh.geometry.attributes;
const buffers = [mesh.instanceMatrix, aTint, aKind];
const H = (x, z) => 25 + .011 * (x % 1000) - .004 * (z % 1000);
let hills = 0, strips = 0;

function verify(rows, ox, oz) {
  const n = Math.min(rows.length, MOST);
  const versions = buffers.map(a => a.version);
  for (const a of buffers) a.array.fill(NaN);
  writePlants(mesh, rows, ox, oz, H);
  assert.equal(mesh.count, n);
  const matrices = [], colours = [], kinds = [];
  for (const { x, z, yaw, l, single, reach, stand, seed } of rows.slice(0, n)) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const dx = c * l / 2, dz = s * l / 2;
    const slope = single ? 0 : (H(x + dx, z - dz) - H(x - dx, z + dz)) / l;
    matrices.push(c, slope, -s, 0, 0, stand.height, 0, 0, s, 0, c, 0, x - ox, H(x, z), z - oz, 1);
    colours.push(...stand.plant, stand.droop ?? stand.wide);
    kinds.push((single ? 1 : 0) + 2 * (stand.shape || 0), seed, l, reach);
    if (single) hills++;
    else strips++;
  }
  for (const [i, values] of [matrices, colours, kinds].entries()) {
    const a = buffers[i];
    assert.equal(a.version, versions[i] + Number(n > 0));
    if (n) assert.deepEqual(a.updateRanges, [{ start: 0, count: values.length }]);
    assert.deepEqual(a.array.subarray(0, values.length), Float32Array.from(values));
    assert(a.array.subarray(values.length).every(Number.isNaN));
  }
}

for (const [crop, day, lat] of [[RICE, 233, 35.8], [BARLEY, 139, 35.2], [GRASS, 113, 36.6]]) {
  const code = (i, j) => encode(i, j, .73, crop);
  for (const near of [1, .7]) {
    const rows = plantsNear(-25314, 207701, { code, stands: standsOf(lat, day), near, open: () => true });
    let step;
    do step = rows.next(); while (!step.done);
    assert(step.value.length);
    verify(step.value, -25314, 207701);
    if (crop === RICE && near === 1) verify([...step.value, ...step.value, ...step.value], -25314, 207701);
  }
}
// Dry fields share both attributes. The fourth colour component carries
// width and the low bit of the shape code still distinguishes single hills.
const bloom = dryStand('buckwheat', 37.6, .5, 250, 'brown');
const garlic = dryStand('garlic', 35, .5, 112, 'red');
assert(bloom.shape > 0 && garlic.wide >= 0);
verify([bloom, garlic].flatMap(stand => [true, false].map(single => ({
  x: 31, z: 44, stand, single, yaw: -.3, seed: .25, reach: 40, l: single ? .5 : 2,
}))), 32, 45);
verify([], 0, 0);
assert(hills && strips);
console.log('[OK] paddy shader buffers:', hills, 'hills and', strips, 'strips');
