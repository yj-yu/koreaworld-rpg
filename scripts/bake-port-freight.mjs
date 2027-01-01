#!/usr/bin/env node
// [BLDG-A] V51 trip anchors for regional container trucks (public/traffic-ext/freight.js zone 'port') -> public/data/port-freight.json
//   terminals: OSM port areas (raw/osm/port-freight-busan.json, scripts/fetch-osm-port-freight.mjs: landuse=port|harbour, industrial=port,
//     industrial ways named as container terminal or pier) of 10 ha or more inside the freight port circles (PORT_LL harbour entries:
//     Busan New Port, North Port, Gamman and Sinseondae). [lat, lon, ha, port] with port 0 New Port, 1 North Port, 2 Gamman.
//   ics: OSM motorway junction nodes that are exits (not JC) inside the port corridor circles (PORT_LL, 1 km pad). [lat, lon].
//   Container trucks drive from a terminal to one of the ICs and back by day (see freight.js portTarget). Which terminal a truck
//   serves and which IC it takes are estimated: there is no per-truck freight data. No names are stored.
// Usage: node scripts/bake-port-freight.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { PORT_LL } from '../public/traffic-ext/freight.js';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/port-freight-busan.json'), OUT = path.join(ROOT, 'public/data/port-freight.json');
const CHECK = process.argv.includes('--check');
if (!fs.existsSync(RAW)) { console.error('[port-freight] raw/osm/port-freight-busan.json missing: node scripts/fetch-osm-port-freight.mjs'); process.exit(CHECK ? 0 : 1); }
const raw = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const M = 111320, mx = la => M * Math.cos(la * Math.PI / 180);
const dist = (a, b, c, d) => Math.hypot((a - c) * M, (b - d) * mx(a));
const HARB = PORT_LL.slice(0, 3);
const r6 = v => Math.round(v * 1e6) / 1e6;
const terminals = [], ics = [];
for (const e of raw.elements) {
  if (e.type !== 'way' || !e.geometry?.length) continue;
  const g = e.geometry, la0 = g[0].lat; let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < g.length - 1; i++) {
    const x0 = (g[i].lon - g[0].lon) * mx(la0), y0 = (g[i].lat - la0) * M, x1 = (g[i + 1].lon - g[0].lon) * mx(la0), y1 = (g[i + 1].lat - la0) * M, k = x0 * y1 - x1 * y0;
    a += k; cx += (x0 + x1) * k; cy += (y0 + y1) * k;
  }
  if (Math.abs(a) < 1e-6) continue;
  cx /= 3 * a; cy /= 3 * a; const ha = Math.abs(a / 2) / 1e4, la = la0 + cy / M, lo = g[0].lon + cx / mx(la0);
  // the nearest port centre whose circle holds it (the North Port and Gamman circles overlap)
  let port = -1, bd = Infinity;
  HARB.forEach(([pa, po, r], i) => { const d = dist(la, lo, pa, po); if (d < r && d < bd) { bd = d; port = i; } });
  if (ha >= 10 && port >= 0) terminals.push([r6(la), r6(lo), Math.round(ha), port]);
}
for (const e of raw.elements) {
  if (e.type !== 'node' || e.tags?.jc) continue;
  if (PORT_LL.some(([pa, po, r]) => dist(e.lat, e.lon, pa, po) < r + 1000)) ics.push([r6(e.lat), r6(e.lon)]);
}
terminals.sort((a, b) => a[3] - b[3] || a[0] - b[0] || a[1] - b[1]); ics.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
// junction nodes a few metres apart (both carriageways) become one IC
const icU = []; for (const p of ics) if (!icU.some(q => dist(p[0], p[1], q[0], q[1]) < 400)) icU.push(p);
const out = JSON.stringify({ estimated: true, source: `OpenStreetMap contributors (ODbL), Overpass ${raw.timestamp || ''}; scripts/fetch-osm-port-freight.mjs, scripts/bake-port-freight.mjs`, terminals, ics: icU }) + '\n';
if (CHECK) { const ok = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === out; console.log(`[port-freight] --check: ${ok ? 'same' : 'differs'}`); process.exit(ok ? 0 : 1); }
fs.writeFileSync(OUT, out);
console.log(`[port-freight] ${terminals.length} terminals (${[0, 1, 2].map(p => terminals.filter(t => t[3] === p).length).join('/')} New Port/North Port/Gamman), ${icU.length} ICs (${ics.length} exit nodes) -> public/data/port-freight.json, estimated`);
