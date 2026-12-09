#!/usr/bin/env node
/**
 * extract-osm-apt-yards.mjs — [BLDG-B97] Extract playground rectangles and bicycle-parking points from OpenStreetMap
 *   into data/osm-apt-yards.json, as input for scripts/bake-apt-yards.mjs.
 *
 * Source: © OpenStreetMap contributors, ODbL 1.0 (Overpass API). Only derived values are stored (rectangle, point;
 *   coordinates rounded to 0.1 m). Raw responses are not stored in the repo.
 *
 * Usage:
 *   node scripts/extract-osm-apt-yards.mjs --fetch           Fetch the Overpass query below (raw response in .cache/osm-apt-yards/)
 *   node scripts/extract-osm-apt-yards.mjs a.json ...        Use already saved Overpass JSON responses
 *
 * Output (deterministic: same input gives the same bytes; sorted, fixed rounding):
 *   play: [[cx, cz, t, a, b], ...]
 *     - leisure=playground ways (closed polygons, at least 4 distinct points). Nodes and relations are skipped (no usable extent).
 *     - The values are the polygon's minimum-area enclosing rectangle: centre cx, cz; long-axis angle t (atan2(z, x),
 *       folded into [−π/2, π/2)); half-length a ≥ half-width b.
 *   bike: [[x, z], ...]
 *     - amenity=bicycle_parking nodes, and the vertex centroid of amenity=bicycle_parking ways.
 *   bench: [[x, z], ...]                — [BLDG-B98] amenity=bench nodes.
 *   shelter: [[x, z, k], ...]           — [BLDG-B98] amenity=shelter nodes; k = 1 shelter_type gazebo|picnic_shelter, 0 no shelter_type
 *                                         (other types — public_transport, weather_shelter, basic_hut … — are skipped).
 *   World coordinates use the manifest.origin formula (x = (lon − lon0)·kx, z = (lat0 − lat)·kz).
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'data/osm-apt-yards.json');
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const AREA = 'area["name"="서울특별시"]["admin_level"="4"]->.s;';
const QUERY = `[out:json][timeout:300];${AREA}(way["leisure"="playground"](area.s);node["amenity"="bicycle_parking"](area.s);way["amenity"="bicycle_parking"](area.s);node["amenity"~"^(bench|shelter)$"](area.s););out tags geom;`;

let inputs = process.argv.slice(2).filter(a => !a.startsWith('--'));
if (process.argv.includes('--fetch')) {
  const dir = path.join(ROOT, '.cache/osm-apt-yards');
  fs.mkdirSync(dir, { recursive: true });
  let txt = '';
  for (let n = 0; n < 4 && !txt.startsWith('{'); n++) {
    if (n) await new Promise(r => setTimeout(r, 30000 * n));
    const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(QUERY), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-apt-yards-extract/1.0' } }).catch(() => null);
    txt = r ? await r.text() : '';
  }
  if (!txt.startsWith('{')) { console.error('[osm-apt-yards] Overpass query failed'); process.exit(1); }
  const f = path.join(dir, 'q1.json');
  fs.writeFileSync(f, txt);
  inputs = [f];
}
if (!inputs.length) { console.error('usage: node scripts/extract-osm-apt-yards.mjs --fetch | <overpass.json>...'); process.exit(1); }

const P = g => [(g.lon - O.lon) * O.kx, (O.lat - g.lat) * O.kz];
const r1 = v => Math.round(v * 10) / 10, r4 = v => Math.round(v * 1e4) / 1e4;
// Minimum-area enclosing rectangle over the polygon's edge directions (the optimum has one side on a hull edge; every hull edge is a polygon edge or inside it)
function rect(pts) {
  let best = null;
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], L = Math.hypot(bx - ax, bz - az);
    if (L < 1e-6) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const [x, z] of pts) { const a = x * ux + z * uz, b = -x * uz + z * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    const A = (a1 - a0) * (b1 - b0);
    if (!best || A < best.A - 1e-9) { const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2; best = { A, cx: ca * ux - cb * uz, cz: ca * uz + cb * ux, ux, uz, a: (a1 - a0) / 2, b: (b1 - b0) / 2 }; }
  }
  if (!best) return null;
  let { ux, uz, a, b } = best;
  if (a < b) { [ux, uz] = [-uz, ux]; [a, b] = [b, a]; }
  let t = Math.atan2(uz, ux);
  if (t >= Math.PI / 2) t -= Math.PI; else if (t < -Math.PI / 2) t += Math.PI;
  return [r1(best.cx), r1(best.cz), r4(t), r1(a), r1(b)];
}

const play = new Map(), bike = new Map(), bench = new Map(), shelter = new Map();
for (const f of inputs) for (const e of JSON.parse(fs.readFileSync(f, 'utf8')).elements) {
  const tg = e.tags || {};
  if (e.type === 'way' && tg.leisure === 'playground' && e.geometry) {
    const pts = e.geometry.map(P);
    if (pts.length > 1 && Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 0.01) pts.pop();
    if (pts.length < 4) continue;
    const r = rect(pts);
    if (r) play.set(e.id, r);
  } else if (e.type === 'node' && tg.amenity === 'bench') {
    const [x, z] = P(e); bench.set(e.id, [r1(x), r1(z)]);
  } else if (e.type === 'node' && tg.amenity === 'shelter' && (!tg.shelter_type || /^(gazebo|picnic_shelter)$/.test(tg.shelter_type))) {
    const [x, z] = P(e); shelter.set(e.id, [r1(x), r1(z), tg.shelter_type ? 1 : 0]);
  } else if (tg.amenity === 'bicycle_parking') {
    const pts = e.type === 'node' ? [P(e)] : (e.geometry || []).map(P);
    if (pts.length) bike.set(e.type + e.id, [r1(pts.reduce((s, p) => s + p[0], 0) / pts.length), r1(pts.reduce((s, p) => s + p[1], 0) / pts.length)]);
  }
}
const srt = L => [...L].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
const out = {
  source: '© OpenStreetMap contributors (Overpass API)', license: 'ODbL 1.0',
  rule: 'play = leisure=playground way minimum-area rectangle [cx, cz, t, a, b]; bike = amenity=bicycle_parking node or way centroid [x, z]; bench = amenity=bench node [x, z]; shelter = amenity=shelter node [x, z, k] (k 1 gazebo|picnic_shelter, 0 untyped); 0.1 m',
  play: srt(play.values()), bike: srt(bike.values()), bench: srt(bench.values()), shelter: srt(shelter.values()),
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
console.log(`[osm-apt-yards] play ${out.play.length} · bike ${out.bike.length} · bench ${out.bench.length} · shelter ${out.shelter.length} → ${path.relative(ROOT, OUT)}`);
