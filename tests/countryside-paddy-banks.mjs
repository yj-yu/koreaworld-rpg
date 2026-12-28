// Check the actual instanced strip geometry, including the float conversions
// in writePlants. The sample centres come from the game. The surrounding
// paddies are synthetic so each crop and orientation can be tested there.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { CELL } from '../public/nature/farmland-plan.js';
import { latitude } from '../public/countryside/field/calendar.js';
import { decode, encode, paddyAt } from '../public/countryside/paddy/blocks.js';
import { BARLEY, GRASS, RICE } from '../public/countryside/paddy/calendar.js';
import { standsOf } from '../public/countryside/paddy/look.js';
import { plantMesh, writePlants } from '../public/countryside/paddy/plants.js';
import { MOST, plantsNear } from '../public/countryside/paddy/rows.js';

const { towns } = JSON.parse(readFileSync(new URL('../public/data/country/towns.json', import.meta.url)));
const { mesh } = plantMesh(THREE);
const m = mesh.instanceMatrix.array;
const kinds = mesh.geometry.getAttribute('aKind').array;

function checkStrips(x, z, code) {
  let tilted = 0;
  for (let k = 0; k < mesh.count; k++) {
    if (kinds[4 * k]) continue; // single hills have no strip
    const half = kinds[4 * k + 2] / 2;
    const o = 16 * k;
    const px = x + m[o + 12];
    const pz = z + m[o + 14];
    const i = Math.floor(px / CELL);
    const j = Math.floor(pz / CELL);
    const { draw, angle } = decode(code(i, j));
    const turn = [Math.cos(angle), Math.sin(angle)];
    const here = paddyAt(i, j, draw, turn, px, pz);
    if (Math.abs(turn[1] * m[o] + turn[0] * m[o + 2]) > .1) tilted++;
    for (const e of [-half, half]) {
      const tip = paddyAt(i, j, draw, turn, px + e * m[o], pz + e * m[o + 2]);
      assert.equal(tip.id, here.id, 'a strip crosses into a neighbouring paddy');
      assert(tip.edge > .39, 'a strip overlaps a dike or a track');
    }
  }
  return tilted;
}

for (const near of [.7, 1]) {
  let tilted = 0;
  let most = 0;
  for (const county of ['김제시', '해남군', '영광군', '철원군', '강진군']) {
    const [, x, z] = towns.find(([name]) => name.split('|')[1] === county);
    for (const angle of [0, .42, Math.PI / 2, 2.69, -1.1]) {
      for (const [crop, day] of [[RICE, 233], [BARLEY, 139], [GRASS, 113], [RICE, 322]]) {
        const code = (i, j) => encode(i, j, angle, crop);
        const stands = standsOf(latitude(z), day);
        const rows = plantsNear(x, z, { code, stands, near, open: () => true });
        let frame;
        do frame = rows.next(); while (!frame.done);
        assert(frame.value.length <= MOST);
        writePlants(mesh, frame.value, x, z, () => 0);
        most = Math.max(most, mesh.count);
        tilted += checkStrips(x, z, code);
      }
    }
  }
  assert(tilted > 0, 'keep diagonal strips inside tall stands');
  assert(most > 900 * near ** 2, 'retain crop density');
  console.log(`[OK] paddy banks at ${near} range, ${tilted} tilted strips, peak ${most} instances`);
}
mesh.geometry.dispose();
mesh.material.dispose();
mesh.dispose();
