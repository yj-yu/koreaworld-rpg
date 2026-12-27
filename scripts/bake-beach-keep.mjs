// Where no concrete sea wall stands on the mainland: along the outlines of data/osm-beaches.json (OpenStreetMap, ODbL), as Jeju has it from
// bake-beaches.mjs, and on a few places with a structure of their own. Writes public/props/mainland-beach-keep.js [x, z, radius].
//   node scripts/bake-beach-keep.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { O } from './lib/korea-cells.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/props/mainland-beach-keep.js'), STEP = 34, R = 28;
const EXTRA = [[127.9848, 34.7182, 115], [129.34905, 35.38578, 45], [129.3478, 35.38675, 45]]; // plaza of Sangju, bar and north arc of Jinha
const at = ([lon, lat]) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz], out = EXTRA.map(([a, b, r]) => [...at([a, b]).map(Math.round), r]);
for (const { ring } of Object.values(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/osm-beaches.json'), 'utf8')).beaches)) {
  const P = ring.map(at); let next = 0, s = 0;
  for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], dx = P[i][0] - a, dz = P[i][1] - b, L = Math.hypot(dx, dz); for (; next < s + L; next += STEP) { const t = (next - s) / L; out.push([Math.round(a + dx * t), Math.round(b + dz * t), R]); } s += L; }
}
const text = `// scripts/bake-beach-keep.mjs output (do not edit by hand). Outlines OSM (ODbL).\n// Beaches of the mainland [x, z, radius]: no concrete sea wall there\nexport const MAINLAND_KEEP = ${JSON.stringify(out)};\n`;
if (process.argv.includes('--check')) { if (fs.readFileSync(OUT, 'utf8') !== text) { console.error('mainland-beach-keep.js is out of date: node scripts/bake-beach-keep.mjs'); process.exit(1); } }
else fs.writeFileSync(OUT, text);
console.log(`[beach-keep] ${out.length} places, ${text.length} B`);
