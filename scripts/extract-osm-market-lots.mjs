#!/usr/bin/env node
// [BLDG-A] V56 OpenStreetMap parking lots around the four big regional traditional markets (Daegu Seomun, Busan Gukje, Gwangju Yangdong,
//   Daejeon Jungang; market centre = the mean of its gates in public/props/market-gates-data.js), as input for scripts/bake-lot-gates.mjs.
// Source: (c) OpenStreetMap contributors, ODbL 1.0 (Overpass API). Only derived values are stored (lot outline in world metres rounded to
//   0.1 m, way id, name, parking type). Raw responses stay in .cache/osm-market-lots/ (git ignored).
// Usage:
//   node scripts/extract-osm-market-lots.mjs --fetch      fetch the Overpass query below (once; --refetch to fetch again), write data/osm-market-lots.json
//   node scripts/extract-osm-market-lots.mjs a.json       use a saved Overpass JSON response
// Output (deterministic, sorted by market then way id), the format of data/osm-station-lots.json:
//   { markets: [[name, x, z], ...], lots: [[wayId, marketIndex, name, parking, [[x, z], ...]], ...] }
//   amenity=parking closed ways within RADIUS m of a market (its nearest market), parking=underground and multi-storey and buildings skipped.
import fs from 'node:fs';
import path from 'node:path';
import { MARKET_GATES } from '../public/props/market-gates-data.js';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'data/osm-market-lots.json'), RADIUS = 500;
const M = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const xz = (la, lo) => [(lo - M.lon) * M.kx, (M.lat - la) * M.kz], ll = (x, z) => [M.lat - z / M.kz, M.lon + x / M.kx], r1 = v => Math.round(v * 10) / 10;
const NAMES = ['seomun', 'gukje', 'yangdong', 'jungang'];
const MK = NAMES.map((name, i) => {
  const G = MARKET_GATES.filter(g => g[4] === i), x = G.reduce((s, g) => s + g[0], 0) / G.length, z = G.reduce((s, g) => s + g[1], 0) / G.length, [lat, lon] = ll(x, z);
  return { name, x, z, lat, lon };
});
const query = `[out:json][timeout:120];(${MK.map(s => `way["amenity"="parking"](around:${RADIUS},${s.lat.toFixed(6)},${s.lon.toFixed(6)});`).join('')});out geom tags;`;
let inputs = process.argv.slice(2).filter(a => !a.startsWith('--'));
if (process.argv.includes('--fetch')) {
  const dir = path.join(ROOT, '.cache/osm-market-lots'), f = path.join(dir, 'lots.json'); fs.mkdirSync(dir, { recursive: true });
  let ok = fs.existsSync(f) && !process.argv.includes('--refetch');
  for (let t = 0; t < 3 && !ok; t++) {
    if (t) await new Promise(r => setTimeout(r, 20000));
    const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(query), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-market-lots-extract/1.0' } }).catch(() => null);
    if (r?.ok) { fs.writeFileSync(f, await r.text()); ok = true; } else console.error('overpass', r?.status);
  }
  if (!ok) process.exit(1);
  inputs = [f];
}
if (!inputs.length) { console.error('usage: node scripts/extract-osm-market-lots.mjs --fetch | <overpass.json>'); process.exit(1); }
const lots = new Map();
for (const f of inputs) for (const e of JSON.parse(fs.readFileSync(f, 'utf8')).elements || []) {
  if (e.type !== 'way' || !e.geometry || lots.has(e.id)) continue;
  const t = e.tags || {}; if (t.parking === 'underground' || t.parking === 'multi-storey' || t.building) continue;
  const g = e.geometry; if (g.length < 4 || g[0].lat !== g.at(-1).lat || g[0].lon !== g.at(-1).lon) continue;
  const P = g.slice(0, -1).map(p => xz(p.lat, p.lon).map(r1)), cx = P.reduce((a, p) => a + p[0], 0) / P.length, cz = P.reduce((a, p) => a + p[1], 0) / P.length;
  let si = -1, sd = RADIUS + 100; MK.forEach((s, i) => { const d = Math.hypot(s.x - cx, s.z - cz); if (d < sd) { sd = d; si = i; } });
  if (si >= 0) lots.set(e.id, [e.id, si, t.name || '', t.parking || '', P]);
}
const out = { markets: MK.map(s => [s.name, r1(s.x), r1(s.z)]), lots: [...lots.values()].sort((a, b) => a[1] - b[1] || a[0] - b[0]) };
fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
console.log(`[osm-market-lots] ${MK.length} markets, ${out.lots.length} lots (${MK.map((s, i) => s.name + ' ' + out.lots.filter(l => l[1] === i).length).join(', ')}) -> ${path.relative(ROOT, OUT)} ${fs.statSync(OUT).size} B`);
