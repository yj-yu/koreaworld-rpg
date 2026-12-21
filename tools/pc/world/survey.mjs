// Inspect the centre chunk of each indexed destination. This is not a claim
// that every site or every point in a province was field surveyed.
import { mkdirSync, writeFileSync } from 'node:fs';
import { inspectPlace, openMap, targets } from './terrain.mjs';

const results = [];
const map = await openMap();
try {
  for (const place of targets) results.push(await inspectPlace(map, place));
} finally {
  map.restore();
}
const provinces = [...new Set(results.map(p => p.province))];
for (const province of provinces) {
  const rows = results.filter(p => p.province === province);
  const count = key => rows.reduce((sum, row) => sum + row[key], 0);
  console.log(province, rows.length, count('faces'), 'faces,', count('roads'), 'road records,', count('buildings'), 'building records');
}
const output = new URL('../../../out/pc-world/', import.meta.url);
mkdirSync(output, { recursive: true });
writeFileSync(new URL('Atlas.json', output), JSON.stringify({ schema: 1, world: 'seoulworld-rpg',
  units: 'm', axes: ['east','up','south'], estimated: true, offline: true, results }, null, 2) + '\n');
console.log('Checked', results.length, 'destinations across', provinces.length, 'regions');
