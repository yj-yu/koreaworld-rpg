#!/usr/bin/env node
// [BLDG-A] V82 city halls outside the 7 metropolitan cities for public/props/civic-sites.js (gpu-a shots-1214-w Gimhae city hall
//   35.2285,128.8890: no flagpoles, plaza or civic front; civic-osm-data.js covers the 7 cities only and the runtime POI names have no
//   city hall there). Same format and building rule as scripts/bake-civic-fronts.mjs (CIVIC_OSM), for an explicit list of OSM nodes
//   (amenity=townhall), fetched one by one from the OSM API v0.6 (--fetch, one per second, ODbL). No names in the output.
//   Building: the regional chunk building (scripts/lib/korea-cells.mjs cellOf) holding the node, else the nearest within 25 m of its
//   outline, with the civic-sites office threshold (bbox 150 m2 or more, height 4 m or more). Point = the node when inside, else the
//   building centroid, else its nearest vertex moved towards the centroid until inside (0.1 m)
//   Output public/props/civic-extra-data.js: CIVIC_EXTRA [[x, z, office 1, word index (civic-sites WORDS)], ...]
//   node scripts/bake-civic-extra.mjs --fetch   -> raw/osm/civic-extra.json, then bake
//   node scripts/bake-civic-extra.mjs [--check] -> public/props/civic-extra-data.js (raw missing: skipped)
import fs from 'node:fs';
import path from 'node:path';
import { xz, cellOf, inPoly, segD } from './lib/korea-cells.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/civic-extra.json'), OUT = path.join(ROOT, 'public/props/civic-extra-data.js');
const CHECK = process.argv.includes('--check'), FETCH = process.argv.includes('--fetch');
// [id, OSM node (amenity=townhall), civic-sites word]
export const HALLS = [['gimhae', 4633863558, '시청']];
const WORDS = ['시청', '군청', '구청', '도청', '보건소', '보건지소', '보건진료소', '행정복지센터', '주민센터', '읍사무소', '면사무소', '병원', '의료원', '요양병원'];

if (FETCH) {
  const nodes = {};
  for (const [id, nid] of HALLS) {
    const r = await fetch(`https://api.openstreetmap.org/api/0.6/node/${nid}.json`, { headers: { 'User-Agent': 'seoulworld-rpg-bake' } });
    if (!r.ok) throw new Error(`[civic-extra] ${id}: OSM API ${r.status}`);
    const n = (await r.json()).elements[0]; nodes[id] = { id: n.id, lat: n.lat, lon: n.lon, amenity: n.tags?.amenity };
    await new Promise(f => setTimeout(f, 1100));
  }
  fs.mkdirSync(path.dirname(RAW), { recursive: true });
  fs.writeFileSync(RAW, JSON.stringify({ fetched: new Date().toISOString(), nodes }));
}
if (!fs.existsSync(RAW)) { console.log('[civic-extra] raw/osm/civic-extra.json missing (skipped; --fetch to get it)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const r1 = v => Math.round(v * 10) / 10;
const rows = [], stats = [];
for (const [id, nid, word] of HALLS) {
  const n = J.nodes[id]; if (!n || n.id !== nid) throw new Error(`[civic-extra] ${id}: node ${nid} not in the raw file`);
  if (n.amenity !== 'townhall') throw new Error(`[civic-extra] ${id}: node ${nid} is not amenity=townhall`);
  const [X, Z] = xz(n.lon, n.lat), tx = Math.floor(X / 500), tz = Math.floor(Z / 500), cands = [];
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const c = cellOf(tx + dx, tz + dz); if (c.seoul) continue;
    c.b.forEach((P, i) => {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, cx = 0, cz = 0;
      for (let k = 0; k < P.length; k += 2) { x0 = Math.min(x0, P[k]); x1 = Math.max(x1, P[k]); z0 = Math.min(z0, P[k + 1]); z1 = Math.max(z1, P[k + 1]); cx += P[k]; cz += P[k + 1]; }
      cx /= P.length / 2; cz /= P.length / 2;
      if (Math.floor(cx / 500) !== tx + dx || Math.floor(cz / 500) !== tz + dz) return;
      if ((x1 - x0) * (z1 - z0) < 150 || (c.bm[i]?.[1] ?? 0) < 4) return;
      let d = inPoly(X, Z, P) ? 0 : Infinity; if (d) for (let k = 0, m = P.length / 2; k < m; k++) { const j = (k + 1) % m; d = Math.min(d, segD(X, Z, P[2 * k], P[2 * k + 1], P[2 * j], P[2 * j + 1])); }
      if (d <= 25) cands.push({ P, d, cx, cz, h: c.bm[i][1], A: (x1 - x0) * (z1 - z0) });
    });
  }
  const b = cands.sort((a, c) => a.d - c.d || c.A - a.A)[0];
  if (!b) throw new Error(`[civic-extra] ${id}: no building of the office threshold within 25 m`);
  let p = b.d === 0 ? [X, Z] : inPoly(b.cx, b.cz, b.P) ? [b.cx, b.cz] : null;
  if (!p) { let vi = 0, vd = Infinity; for (let k = 0; k < b.P.length; k += 2) { const d = Math.hypot(b.P[k] - X, b.P[k + 1] - Z); if (d < vd) { vd = d; vi = k; } } for (let t = 0.05; t <= 0.95 && !p; t += 0.05) { const q = [b.P[vi] + (b.cx - b.P[vi]) * t, b.P[vi + 1] + (b.cz - b.P[vi + 1]) * t]; if (inPoly(q[0], q[1], b.P)) p = q; } }
  if (!p) throw new Error(`[civic-extra] ${id}: no point inside the building`);
  rows.push([r1(p[0]), r1(p[1]), 1, WORDS.indexOf(word)]);
  stats.push(`${id}: node ${b.d === 0 ? 'inside' : b.d.toFixed(1) + ' m from'} a ${Math.round(b.A)} m2 bbox, ${b.h} m building`);
}
rows.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const body = `// scripts/bake-civic-extra.mjs output (do not edit by hand). OSM (ODbL) amenity=townhall nodes outside the 7 metropolitan cities, no names\n`
  + `// [x, z, office 1, word index (public/props/civic-sites.js WORDS)], the point inside a regional chunk building\n`
  + `export const CIVIC_EXTRA = ${JSON.stringify(rows)};\n`;
if (CHECK) { const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''; if (cur !== body) { console.error('[civic-extra] --check: public/props/civic-extra-data.js differs from the bake'); process.exit(1); } console.log('[civic-extra] --check ok'); }
else fs.writeFileSync(OUT, body);
console.log(`[civic-extra] ${stats.join('; ')} -> ${rows.length} sites`);
