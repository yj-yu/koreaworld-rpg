// Land cover of the finished estate of Haengdang 7 (라체르보 푸르지오 써밋): bare soil and wild green of the old map give way to plain paved ground, the two parks
// become lawn. What lies there close up comes from ground.py. Heights stay. Running it again changes nothing. ESTIMATE: the outlines of the parks.
//   node scripts/haengdang-estate/cover.mjs [--check]     Afterwards: build-playgrounds.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const at = p => new URL('../../' + p, import.meta.url), json = p => JSON.parse(readFileSync(at(p))), check = process.argv.includes('--check');
const { terrain } = json('public/chunks/manifest.json'), [LOT] = json('scripts/lib/seoul-new-estates.json').lots['10,1'];
export const PARKS = [[5118, 966, 5150, 944, 5160, 950, 5157, 1000, 5157, 1060, 5156, 1120, 5168, 1158, 5130, 1140, 5140, 1120, 5140, 1080, 5147, 1060, 5146, 1030, 5122, 998, 5113, 980],
  [5288, 944, 5330, 944, 5348, 980, 5352, 1000, 5330, 1030, 5300, 1078, 5288, 1092, 5289, 1000]];
const inside = (x, z, P) => { let hit = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) hit = !hit; return hit; };
let points = 0;
for (const tz of [0, 1]) {
  const file = at('public/' + terrain.template.replace('{tx}', 5).replace('{tz}', tz)), b = readFileSync(file), cell = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14), cover = 16 + n * n * 2; let changed = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = 5000 + (i - halo) * cell, z = tz * 1000 + (j - halo) * cell, was = b[cover + j * n + i], now = PARKS.some(P => inside(x, z, P)) ? 32 : inside(x, z, LOT) ? 0 : was;
    if (now !== was) { b[cover + j * n + i] = now; changed++; }
  }
  if (changed && !check) writeFileSync(file, b);
  points += changed;
}
console.log(`[haengdang-estate] ${points} points of land cover ${check ? 'differ' : 'changed'}`);
if (check && points) process.exit(1);
