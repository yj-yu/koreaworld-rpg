#!/usr/bin/env node
// Data for public/nature/play-parks.js: what already stands in the small parks of Seoul, so that no playground is doubled or built through.
//   in: public/data/seoul-small-parks.json (outlines, Overture), public/chunks/bake.json (baked models), data/osm-apt-yards.json (leisure=playground, (c) OpenStreetMap contributors, ODbL)
//   out: public/data/nature/play-parks.json { skip: [park index: has a baked playground or school yard in it or within 10 m],
//     osm: { index: [x, z, axis, length, width] } surveyed playground rectangle, by: { index: [x, z, r, ...] } baked models in the park (r: estimated reach) }
// Usage: node scripts/nature/play-parks.mjs
import fs from 'node:fs';
const J = f => JSON.parse(fs.readFileSync(new URL('../../' + f, import.meta.url)));
const parks = J('public/data/seoul-small-parks.json').p, rows = J('public/chunks/bake.json'), { names } = J('public/chunks/bake-meta.json'), osm = J('data/osm-apt-yards.json').play;
const BIG = { 'pitch-badminton': 8, 'pitch-basketball': 17, 'pitch-tennis': 19, 'pitch-soccer': 45, 'plaza-fountain-round': 6, 'plaza-fountain-rect': 8, 'public-toilet': 5, 'ddareungi-station': 6, 'park-pavilion': 4, 'hanriver-shade-pergola': 4, 'parking-lot': 12, 'bike-rack': 2, 'seoul-convenience-front': 3 };
const pip = (x, z, P) => { let c = false; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) if ((P[i * 2 + 1] > z) !== (P[j * 2 + 1] > z) && x < (P[j * 2] - P[i * 2]) * (z - P[i * 2 + 1]) / (P[j * 2 + 1] - P[i * 2 + 1]) + P[i * 2]) c = !c; return c; };
const edge = (x, z, P) => { let d = 1e9; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) { const ax = P[j * 2], az = P[j * 2 + 1], dx = P[i * 2] - ax, dz = P[i * 2 + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return d; };
const grid = new Map(), C = 100, f = Math.floor;
parks.forEach(([, , P], i) => { const X = P.filter((_, k) => !(k & 1)), Z = P.filter((_, k) => k & 1); for (let x = f((Math.min(...X) - 10) / C); x <= f((Math.max(...X) + 10) / C); x++) for (let z = f((Math.min(...Z) - 10) / C); z <= f((Math.max(...Z) + 10) / C); z++) { const k = x + ',' + z; grid.has(k) ? grid.get(k).push(i) : grid.set(k, [i]); } });
const at = (x, z) => grid.get(f(x / C) + ',' + f(z / C)) || [], skip = new Set(), by = {}, os = {};
for (const [s, x, , z] of rows) for (const i of at(x, z)) {
  const P = parks[i][2], n = names[s], inn = pip(x, z, P);
  if (n === 'apt-playground' && (inn || edge(x, z, P) < 10) || inn && /^school-yard/.test(n)) skip.add(i); else if (inn) (by[i] ??= []).push(Math.round(x * 10) / 10, Math.round(z * 10) / 10, BIG[n] || 1);
}
for (const r of osm) for (const i of at(r[0], r[1])) if (pip(r[0], r[1], parks[i][2]) && !skip.has(i) && (!os[i] || os[i][3] * os[i][4] < r[3] * r[4])) os[i] = r;
for (const i of skip) delete by[i];
const o = JSON.stringify({ source: 'OpenStreetMap contributors (ODbL), Overture Maps, bake.json', skip: [...skip].sort((a, b) => a - b), osm: os, by });
fs.mkdirSync(new URL('../../public/data/nature/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../../public/data/nature/play-parks.json', import.meta.url), o);
console.log('skip', skip.size, 'osm', Object.keys(os).length, 'with models', Object.keys(by).length, 'bytes', o.length);
