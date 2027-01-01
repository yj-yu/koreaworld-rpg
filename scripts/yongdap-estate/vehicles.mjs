// Takes the lorries, diggers and cranes of the former building site off the ground of 성동자이 리버뷰 (redevelopment of Yongdap-dong): the towers are up
// and the big machines have left. Changes tiles p_1_-1 and p_1_0 of public/data/site-veh and site-big only. A new run of bake-site-vehicles.mjs
// brings them back, so run this after it. Running it again changes nothing.   node scripts/yongdap-estate/vehicles.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
const at = p => new URL('../../' + p, import.meta.url), check = process.argv.includes('--check'), [LOT] = JSON.parse(readFileSync(at('scripts/lib/seoul-new-estates.json'))).lots['12,-1'];
const inside = (x, z, P) => { let hit = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) hit = !hit; return hit; };
let gone = 0;
for (const dir of ['site-veh', 'site-big']) for (const [tx, tz] of [[1, -1], [1, 0]]) {
  const file = at(`public/data/${dir}/p_${tx}_${tz}.bin`), b = readFileSync(file), n = b.readUInt32LE(4), keep = [];
  for (let i = 0; i < n; i++) { const o = 8 + i * 6; if (!inside(tx * 6000 + b.readUInt16LE(o) * .15, tz * 6000 + b.readUInt16LE(o + 2) * .15, LOT)) keep.push(b.subarray(o, o + 6)); }
  if (keep.length === n) continue;
  gone += n - keep.length;
  const head = Buffer.from(b.subarray(0, 8)); head.writeUInt32LE(keep.length, 4);
  if (!check) writeFileSync(file, Buffer.concat([head, ...keep]));
}
console.log(`[yongdap-estate] ${gone} site vehicles ${check ? 'still there' : 'taken away'}`);
if (check && gone) process.exit(1);
