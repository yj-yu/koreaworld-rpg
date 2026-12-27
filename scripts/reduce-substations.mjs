#!/usr/bin/env node
// What OpenStreetMap knows about the substations of South Korea, cut down to what scripts/bake-substations.mjs needs -> data/energy/substations-osm.json
// In: two files collected with Overpass by PyPSA-KR (https://github.com/RogerKwak/PyPSA-KR, commit 5c20b27), OpenStreetMap contributors (ODbL):
//   data/osm/clean/all_clean_substations.geojson  its first records are the objects tagged as substations (the middle of the outline, no outline). The thousands after
//     them, with tag_area 0, are line ends that PyPSA adds by itself: they are no evidence of a substation and are left out.
//   data/osm/clean/all_clean_lines.geojson        lines of 154 kV and more
// Out: mapped [lon, lat, kV]; ends [lon, lat, kV]: where an overhead line stops at a point that no other line touches.
// Usage: node scripts/reduce-substations.mjs <folder with the two files>
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
if (!dir) throw Error('folder of the two PyPSA-KR files?');
const read = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).features;
const round = v => Math.round(v * 1e5) / 1e5;
const key = ([lon, lat]) => round(lon) + ',' + round(lat);
const kv = p => Math.round(+p.voltage / 1000);
const order = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

const mapped = read('all_clean_substations.geojson').map(f => f.properties)
  .filter(p => p.symbol === 'substation' && p.tag_area === null && !p.under_construction)
  .map(p => [round(p.lon), round(p.lat), kv(p)]).sort(order);

const ways = new Map(); // some lines are listed twice
for (const { properties: p, geometry: g } of read('all_clean_lines.geojson')) {
  if (g.type === 'LineString' && !p.under_construction) ways.set(key(g.coordinates[0]) + key(g.coordinates.at(-1)) + g.coordinates.length, { p, P: g.coordinates });
}
const uses = new Map();
for (const { P } of ways.values()) for (const q of P) uses.set(key(q), (uses.get(key(q)) || 0) + 1);
const ends = [];
for (const { p, P } of ways.values()) {
  if (p.tag_type !== 'line' || p.underground) continue;
  for (const q of [P[0], P.at(-1)]) if (uses.get(key(q)) === 1) ends.push([round(q[0]), round(q[1]), kv(p)]);
}
ends.sort(order);

const out = { source: 'OpenStreetMap contributors (ODbL), collected by PyPSA-KR, commit 5c20b27', note: 'scripts/reduce-substations.mjs. lon, lat, kV', mapped, ends };
fs.writeFileSync('data/energy/substations-osm.json', JSON.stringify(out).replace(/"(mapped|ends)":\[/g, '\n"$1":[') + '\n');
console.log(`[substations] ${mapped.length} mapped, ${ends.length} line ends of ${ways.size} lines`);
