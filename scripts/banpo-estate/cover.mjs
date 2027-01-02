// Land cover of Banpo Jugong 1 as it is built again. Trinione (래미안 트리니원): the lawns and yards of the demolished flats give way to plain paved ground,
// what lies there close up comes from ground.py. The two new schools beside it: paved lots with a sand yard each. Yards read by eye off the picture
// of January 2026, to about 5 m (ESTIMATE). The building site of The H Banpo 124 is painted by scripts/paint-yards-seoul.mjs. Heights stay.
// Running it again changes nothing. Before scripts/add-seoul-gap-buildings.mjs, which keeps houses off school yards.
//   node scripts/banpo-estate/cover.mjs [--check]     Afterwards: build-playgrounds.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const at = p => new URL('../../' + p, import.meta.url), json = p => JSON.parse(readFileSync(at(p))), check = process.argv.includes('--check');
const manifest = json('public/chunks/manifest.json'), { terrain } = manifest, { finished: [{ ring }] } = json('data/seoul-sites/sites.json');
const PAVED = 0, YARD = 4, EARTH = 12; // earth: painted by paint-yards-seoul.mjs along the hoarding next door
export const LOT = ring.flat(), SCHOOLS = [1100, 7016, 1181, 7002, 1240, 6989, 1290, 6977, 1306, 7020, 1300, 7066, 1240, 7090, 1120, 7122];
export const YARDS = [[1172, 7069, 1213, 7059, 1219, 7086, 1172, 7098], [1262, 7044, 1296, 7036, 1296, 7062, 1264, 7073]];
const inside = (x, z, P) => { let hit = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) hit = !hit; return hit; };
let points = 0;
for (const key of terrain.tiles) {
  const [tx, tz] = key.split(',').map(Number);
  if (tx < -1 || tx > 2 || tz < 5 || tz > 8) continue;
  const file = at('public/' + terrain.template.replace('{tx}', tx).replace('{tz}', tz)), b = readFileSync(file), cell = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14), cover = 16 + n * n * 2; let changed = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = tx * 1000 + (i - halo) * cell, z = tz * 1000 + (j - halo) * cell, was = b[cover + j * n + i];
    const now = was === EARTH ? was : YARDS.some(P => inside(x, z, P)) ? YARD : inside(x, z, LOT) || inside(x, z, SCHOOLS) ? PAVED : was;
    if (now !== was) { b[cover + j * n + i] = now; changed++; }
  }
  if (changed && !check) writeFileSync(file, b);
  points += changed;
}
// The yards of the demolished schools, which would keep the new houses out; build-playgrounds.mjs puts the new ones in
if (!check) {
  const list = manifest.playgrounds['2,14'] || [], keep = list.filter(([x, z]) => !inside(x, z, SCHOOLS));
  if (keep.length < list.length) { manifest.playgrounds['2,14'] = keep; writeFileSync(at('public/chunks/manifest.json'), JSON.stringify(manifest)); }
}
console.log(`[banpo-estate] ${points} points of land cover ${check ? 'differ' : 'changed'}`);
if (check && points) process.exit(1);
