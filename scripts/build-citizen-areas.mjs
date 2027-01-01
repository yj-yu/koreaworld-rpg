// Local arrival points from the bus stop tiles: OSM via Overture (ODbL), or the city's own bus data where public/bus has it.
// Run again after the tiles change (scripts/build-korea-bus-stops.mjs).
// A stop is a public arrival point, not a person's address. Exclude areas with
// no mapped stop nearby instead of inventing a spawn (especially small islands).
import fs from 'node:fs';
const json = f => JSON.parse(fs.readFileSync('public/' + f + '.json'));
const { origin: o } = json('chunks/manifest');
const areas = [], tiles = new Map();
for (const [sido, district, lat, lon] of json('data/korea-atlas').regions) {
  const x = (lon - o.lon) * o.kx, z = (o.lat - lat) * o.kz, stops = [];
  for (let i = Math.floor((x - 2500) / 16000); i <= Math.floor((x + 2500) / 16000); i++)
    for (let j = Math.floor((z - 2500) / 16000); j <= Math.floor((z + 2500) / 16000); j++) {
      const key = 'korea/bs_' + i + '_' + j;
      if (!tiles.has(key)) tiles.set(key, fs.existsSync('public/' + key + '.json') ? json(key) : []);
      for (const [a,b] of tiles.get(key)) {
        const d = Math.hypot(a / 10 - x, b / 10 - z);
        if (d < 2500) stops.push([d,a,b]);
      }
    }
  const points = [];
  for (const [,a,b] of stops.sort((a,b) => a[0] - b[0])) {
    if (points.every(([u,v]) => Math.hypot(u-a,v-b) >= 1800)) points.push([a,b]);
    if (points.length === 8) break;
  }
  if (points.length >= 3) areas.push([sido,district,points]);
}
const out = { source: 'korea-atlas.json, korea/bs_*.json (OpenStreetMap via Overture, ODbL, and the city bus data of public/bus), decimetres from manifest origin', origin:o, areas };
fs.writeFileSync('public/data/npc/citizen-areas.json', JSON.stringify(out) + '\n');
console.log(areas.length, new Set(areas.map(a => a[0])).size);
