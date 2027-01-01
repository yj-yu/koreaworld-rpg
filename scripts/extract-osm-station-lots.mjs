#!/usr/bin/env node
// [BLDG-A] V34 OpenStreetMap parking lots around the regional KTX and SRT stations, as input for scripts/bake-share-cars.mjs.
// Source: © OpenStreetMap contributors, ODbL 1.0 (Overpass API). Only derived values are stored (lot outline in world metres rounded to 0.1 m,
//   way id, name, parking type). Raw responses stay in .cache/osm-station-lots/ (git ignored).
// Stations: research/nationsim/data/regional_rail.json, stations of kind ktx lines (positions approximate), outside Seoul chunks.
// Usage:
//   node scripts/extract-osm-station-lots.mjs --fetch      fetch the Overpass query below, then write data/osm-station-lots.json
//   node scripts/extract-osm-station-lots.mjs a.json       use a saved Overpass JSON response
// Output (deterministic, sorted by station name then way id):
//   { stations: [[name, x, z], ...], lots: [[wayId, stationIndex, name, parking, [[x, z], ...]], ...] }
//   amenity=parking closed ways within 600 m of a station (its nearest station), parking=underground and multi-storey skipped.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'data/osm-station-lots.json');
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), M = O.origin;
const xz = (la, lo) => [(lo - M.lon) * M.kx, (M.lat - la) * M.kz], r1 = v => Math.round(v * 10) / 10;
const RR = JSON.parse(fs.readFileSync(path.join(ROOT, 'research/nationsim/data/regional_rail.json'), 'utf8')), ids = new Set();
for (const l of RR.lines) if (l.kind === 'ktx') for (const s of l.stations) ids.add(s);
const ST = [...ids].map(i => RR.stations[i]).map(s => { const [x, z] = xz(s.lat, s.lon); return { name: s.name, lat: s.lat, lon: s.lon, x, z }; })
  .filter(s => !O.chunks[Math.floor(s.x / 500) + ',' + Math.floor(s.z / 500)]).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
const query = S => `[out:json][timeout:120];(${S.map(s => `way["amenity"="parking"](around:600,${s.lat},${s.lon});`).join('')});out geom tags;`;
let inputs = process.argv.slice(2).filter(a => !a.startsWith('--'));
if (process.argv.includes('--fetch')) {
  // 6 stations a request (one request for all returned 502), 20 s apart, 3 tries each; a batch already in the cache is kept unless --refetch
  const dir = path.join(ROOT, '.cache/osm-station-lots'); fs.mkdirSync(dir, { recursive: true }); inputs = [];
  for (let k = 0; k < ST.length; k += 6) {
    const f = path.join(dir, `lots-${k / 6}.json`); let ok = false;
    for (let t = 0; t < 3 && !ok; t++) {
      if (fs.existsSync(f) && !process.argv.includes("--refetch")) { ok = true; break; }
      if (k || t) await new Promise(r => setTimeout(r, 20000));
      const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(query(ST.slice(k, k + 6))), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-station-lots-extract/1.0' } }).catch(() => null);
      if (r?.ok) { fs.writeFileSync(f, await r.text()); ok = true; } else console.error('overpass', r?.status, 'batch', k / 6);
    }
    if (!ok) process.exit(1); inputs.push(f);
  }
}
if (!inputs.length) { console.error('usage: node scripts/extract-osm-station-lots.mjs --fetch | <overpass.json>'); process.exit(1); }
const lots = new Map();
for (const f of inputs) for (const e of JSON.parse(fs.readFileSync(f, 'utf8')).elements || []) {
  if (e.type !== 'way' || !e.geometry || lots.has(e.id)) continue;
  const t = e.tags || {}; if (t.parking === 'underground' || t.parking === 'multi-storey' || t.building) continue;
  const g = e.geometry; if (g.length < 4 || g[0].lat !== g.at(-1).lat || g[0].lon !== g.at(-1).lon) continue;
  const P = g.slice(0, -1).map(p => xz(p.lat, p.lon).map(r1)), cx = P.reduce((a, p) => a + p[0], 0) / P.length, cz = P.reduce((a, p) => a + p[1], 0) / P.length;
  let si = -1, sd = 600; ST.forEach((s, i) => { const d = Math.hypot(s.x - cx, s.z - cz); if (d < sd) { sd = d; si = i; } });
  if (si >= 0) lots.set(e.id, [e.id, si, t.name || '', t.parking || '', P]);
}
const out = { stations: ST.map(s => [s.name, r1(s.x), r1(s.z)]), lots: [...lots.values()].sort((a, b) => a[1] - b[1] || a[0] - b[0]) };
fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
console.log(`[osm-station-lots] ${ST.length} stations, ${out.lots.length} lots -> ${path.relative(ROOT, OUT)} ${fs.statSync(OUT).size} B`);
