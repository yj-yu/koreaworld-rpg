// Diggers, tippers, mixers and truck cranes (public/data/site-veh, site-big) leave the ground of Haengdang 7: the map of 2022 still called it a building site, the estate
// was finished in July 2025. Other vehicles stay as they are. Running it again changes nothing.   node scripts/haengdang-estate/site-vehicles.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
const at = p => new URL('../../' + p, import.meta.url), [LOT] = JSON.parse(readFileSync(at('scripts/lib/seoul-new-estates.json'))).lots['10,1'], check = process.argv.includes('--check');
const inside = (x, z, P) => { let hit = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) hit = !hit; return hit; };
let gone = 0;
for (const d of ['site-veh', 'site-big']) { // head: 'ALPK', count; six bytes each: x and z in steps of 15 cm, turn, kind (scripts/bake-site-vehicles.mjs)
  const f = at(`public/data/${d}/p_0_0.bin`), b = readFileSync(f), rows = Array.from({ length: b.readUInt32LE(4) }, (_, i) => b.subarray(8 + i * 6, 14 + i * 6)), left = rows.filter(r => !inside(r.readUInt16LE(0) * .15, r.readUInt16LE(2) * .15, LOT));
  if (left.length === rows.length) continue;
  gone += rows.length - left.length; const head = Buffer.from(b.subarray(0, 8)); head.writeUInt32LE(left.length, 4); if (!check) writeFileSync(f, Buffer.concat([head, ...left]));
}
console.log(`[haengdang-estate] ${gone} building machines ${check ? 'still stand' : 'left'}`); if (check && gone) process.exit(1);
