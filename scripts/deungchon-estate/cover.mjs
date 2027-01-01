// Land cover of the finished estate of Deungchon 1 (힐스테이트 등촌역): trees and grass that stood between the old houses give way to plain paved ground.
// What lies there close up comes from ground.py. Heights stay. Running it again changes nothing.
//   node scripts/deungchon-estate/cover.mjs [--check]     Afterwards: fill-estate-green.mjs, paint-estate-green.mjs, build-playgrounds.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const at = p => new URL('../../' + p, import.meta.url), json = p => JSON.parse(readFileSync(at(p))), check = process.argv.includes('--check');
const { terrain } = json('public/chunks/manifest.json'), [LOT] = json('scripts/lib/seoul-new-estates.json').lots['-21,3'];
const inside = (x, z, P) => { let hit = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) hit = !hit; return hit; };
let points = 0;
for (const key of terrain.tiles) {
  const [tx, tz] = key.split(',').map(Number);
  if (tx < -12 || tx > -10 || tz < 1 || tz > 2) continue;
  const file = at('public/' + terrain.template.replace('{tx}', tx).replace('{tz}', tz)), b = readFileSync(file), cell = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14), cover = 16 + n * n * 2; let changed = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (b[cover + j * n + i] && inside(tx * 1000 + (i - halo) * cell, tz * 1000 + (j - halo) * cell, LOT)) { b[cover + j * n + i] = 0; changed++; }
  if (changed && !check) writeFileSync(file, b);
  points += changed;
}
console.log(`[deungchon-estate] ${points} points of land cover ${check ? 'differ' : 'changed'}`);
if (check && points) process.exit(1);
