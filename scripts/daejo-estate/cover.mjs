// Land cover of the finished estate of Daejo 1 (힐스테이트 메디알레): the bare soil of the building site and the wild green left from before give way to
// plain paved ground, and the children's park becomes lawn. What lies there close up comes from plan.py. Heights stay. Running it again changes nothing.
//   node scripts/daejo-estate/cover.mjs [--check]     Afterwards: fill-estate-green.mjs, paint-estate-green.mjs, build-playgrounds.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const at = p => new URL('../../' + p, import.meta.url), json = p => JSON.parse(readFileSync(at(p))), check = process.argv.includes('--check');
const { terrain } = json('public/chunks/manifest.json'), [LOT] = json('scripts/lib/seoul-new-estates.json').lots['-10,-10'];
export const PARK = [-4962, -4842, -4918, -4842, -4905, -4868, -4880, -4849, -4838, -4818, -4852, -4806, -4862, -4780, -4898, -4792, -4906, -4801, -4962, -4788, -4974, -4798];
const inside = (x, z, P) => { let hit = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) hit = !hit; return hit; };
let points = 0;
for (const key of terrain.tiles) {
  const [tx, tz] = key.split(',').map(Number);
  if (tx < -6 || tx > -4 || tz < -7 || tz > -4) continue;
  const file = at('public/' + terrain.template.replace('{tx}', tx).replace('{tz}', tz)), b = readFileSync(file), cell = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14), cover = 16 + n * n * 2; let changed = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = tx * 1000 + (i - halo) * cell, z = tz * 1000 + (j - halo) * cell, was = b[cover + j * n + i], now = inside(x, z, PARK) ? 32 : inside(x, z, LOT) && was !== 32 ? 0 : was;
    if (now !== was) { b[cover + j * n + i] = now; changed++; }
  }
  if (changed && !check) writeFileSync(file, b);
  points += changed;
}
console.log(`[daejo-estate] ${points} points of land cover ${check ? 'differ' : 'changed'}`);
if (check && points) process.exit(1);
