// Walls of new apartment estates (data/new-estate-walls.json) -> "estates" in public/data/building-colors.json: one look per
// estate and the middle of every tower that takes it. src/worker-init-data.js turns them into rows of the wall registry.
// Run it again after a data step that moves, adds or removes apartment towers. Then: node scripts/recolor-hlod.mjs --area new-estates
//   node scripts/add-estate-walls.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk, CHUNK_SIZE } from '../src/chunk-format.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const json = path => JSON.parse(read(path));
const TARGET = 'public/data/building-colors.json', APARTMENT = 1, TOWER = 28;
const chunks = json('public/chunks/manifest.json').chunks, regional = json('scripts/lib/regional-new-estates.json').add;
const { estates } = json('data/new-estate-walls.json');
const centre = pts => [0, 1].map(axis => pts.reduce((s, v, i) => s + (i % 2 === axis ? v : 0), 0) * 2 / pts.length);
const inside = (x, z, P) => {
  let hit = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2)
    if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) hit = !hit;
  return hit;
};
const tiles = new Map();
// Apartments of one 500 m tile: the Seoul chunk, and the towers this project added beyond the city line.
function lots(key) {
  if (!tiles.has(key)) {
    const file = chunks[key]?.file, list = file ? decodeChunk(read('public/chunks/' + file)).buildings : [];
    tiles.set(key, [...list.map(b => ({ kind: b.kind ?? b.k, h: b.h, at: centre(b.pts) })), ...(regional[key] || []).map(([h, kind, , pts]) => ({ kind, h, at: centre(pts) }))]);
  }
  return tiles.get(key);
}
const taken = new Set(), older = json(TARGET).buildings;
const registered = ([x, z]) => older.some(b => Math.hypot((b.lon - 126.978) * 88237.38 - x, (37.5665 - b.lat) * 110950 - z) < (b.r || 18));
const rows = estates.map(({ n, wall, dark, windows, areas }) => {
  const at = [];
  for (const P of areas) {
    const xs = P.filter((_, i) => i % 2 === 0), zs = P.filter((_, i) => i % 2), tile = v => Math.floor(v / CHUNK_SIZE);
    for (let tx = tile(Math.min(...xs)) - 1; tx <= tile(Math.max(...xs)) + 1; tx++) for (let tz = tile(Math.min(...zs)) - 1; tz <= tile(Math.max(...zs)) + 1; tz++) {
      for (const b of lots(tx + ',' + tz)) {
        const [x, z] = b.at.map(v => Math.round(v)), key = x + ',' + z;
        if (b.kind !== APARTMENT || b.h < TOWER || taken.has(key) || !inside(...b.at, P) || registered(b.at)) continue;
        taken.add(key); at.push([x, z]);
      }
    }
  }
  at.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return { n, wall, dark, windows, at: at.flat() };
}).filter(row => row.at.length);
const old = read(TARGET).toString(), line = '  "estates": [\n' + rows.map(row => '    ' + JSON.stringify(row)).join(',\n') + '\n  ],\n';
const text = old.replace(/^ {2}"estates": \[\n[\s\S]*?\n {2}\],\n/m, '').replace(/^ *"buildings": \[/m, m => line + m);
JSON.parse(text);
if (process.argv.includes('--check')) {
  if (old !== text) { console.error('Run node scripts/add-estate-walls.mjs'); process.exit(1); }
} else writeFileSync(new URL('../' + TARGET, import.meta.url), text);
console.log(rows.length, 'estates,', taken.size, 'towers,', line.length, 'bytes');
if (process.argv.includes('--list')) for (const row of rows) console.log(row.n, row.at.length / 2, row.windows);
