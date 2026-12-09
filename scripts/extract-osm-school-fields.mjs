#!/usr/bin/env node
/**
 * extract-osm-school-fields.mjs — [BLDG-B85] Extract school sports-field rectangles and education-site extents from OpenStreetMap
 *   into data/osm-school-fields.json, as input for build-playgrounds.mjs.
 *
 * Source: © OpenStreetMap contributors, ODbL 1.0 (Overpass API). Only derived values are stored (rectangle, bounding box,
 *   point; coordinates rounded to 0.1 m). Raw responses are not stored in the repo.
 *   Positions are real OSM data; goal, platform and pull-up bar placement in build-playgrounds stays procedural estimated.
 *
 * Usage:
 *   node scripts/extract-osm-school-fields.mjs --fetch           Fetch both Overpass queries below (raw responses in .cache/osm-school/)
 *   node scripts/extract-osm-school-fields.mjs a.json b.json    Use already saved Overpass JSON responses
 *
 * Output (deterministic: same input gives the same bytes; sorted, fixed rounding):
 *   fields: [[cx, cz, t, a, b, sx, sz], ...]
 *     - A school field is leisure=track, or leisure=pitch with sport absent or one of
 *       soccer|multi|futsal|baseball|running|athletics|softball|american_football|rugby.
 *     - Its polygon area must be at least 600 m², and its bbox centre must be inside an amenity=school polygon or within 15 m of one.
 *     - The values are the polygon's minimum-area enclosing rectangle:
 *       centre cx, cz; long-axis angle t (atan2(z, x), folded into [−π/2, π/2)); half-length a and half-width b.
 *     - sx, sz is the bbox centre of the school polygon the field belongs to.
 *   edu: [[x0, z0, x1, z1], ...]
 *     - Bounding boxes of amenity=school, university and college polygons.
 *   eduPts: [[x, z], ...]
 *     - Nodes tagged amenity=school, university or college.
 *   World coordinates use the manifest.origin formula (x = (lon − lon0)·kx, z = (lat0 − lat)·kz).
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'data/osm-school-fields.json');
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const AREA = 'area["name"="서울특별시"]["admin_level"="4"]->.s;';
const QUERIES = [
  `[out:json][timeout:300];${AREA}(way["leisure"~"^(pitch|track)$"](area.s);relation["leisure"~"^(pitch|track)$"](area.s);way["amenity"="school"](area.s);relation["amenity"="school"](area.s););out tags geom;`,
  `[out:json][timeout:300];${AREA}(node["amenity"~"^(school|university|college)$"](area.s);way["amenity"~"^(university|college)$"](area.s);relation["amenity"~"^(university|college)$"](area.s););out tags geom;`,
];

let inputs = process.argv.slice(2).filter(a => !a.startsWith('--'));
if (process.argv.includes('--fetch')) {
  const dir = path.join(ROOT, '.cache/osm-school');
  fs.mkdirSync(dir, { recursive: true });
  inputs = [];
  for (const [i, q] of QUERIES.entries()) {
    let txt = '';
    for (let n = 0; n < 4 && !txt.startsWith('{'); n++) {
      if (n) await new Promise(r => setTimeout(r, 30000 * n));
      const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-school-fields-extract/1.0' } }).catch(() => null);
      txt = r ? await r.text() : '';
    }
    if (!txt.startsWith('{')) { console.error(`[osm-school-fields] Overpass query ${i + 1} failed`); process.exit(1); }
    const f = path.join(dir, `q${i + 1}.json`);
    fs.writeFileSync(f, txt);
    inputs.push(f);
  }
}
if (!inputs.length) { console.error('usage: node scripts/extract-osm-school-fields.mjs --fetch | <overpass.json>...'); process.exit(1); }

const P = g => [(g.lon - O.lon) * O.kx, (O.lat - g.lat) * O.kz];
const ringsOf = e => (e.type === 'way' ? [e.geometry] : (e.members || []).filter(m => m.type === 'way' && m.role !== 'inner').map(m => m.geometry)).filter(g => g && g.length >= 3).map(g => g.map(P));
const area = r => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(s / 2); };
const inR = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) != (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const dSeg = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0; return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const dist = (R, x, z) => { let d = Infinity; for (const r of R) { if (inR(r, x, z)) return 0; for (let i = 0; i < r.length; i++) d = Math.min(d, dSeg(x, z, r[i], r[(i + 1) % r.length])); } return d; };
const bbox = pts => [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))];
// minimum-area enclosing rectangle: try each convex hull edge direction
const hull = pts => {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
};
const minRect = pts => {
  const H = hull(pts);
  let best = null;
  for (let i = 0; i < H.length; i++) {
    const [ax, az] = H[i], [bx, bz] = H[(i + 1) % H.length], t = Math.atan2(bz - az, bx - ax), ux = Math.cos(t), uz = Math.sin(t);
    let p0 = Infinity, p1 = -Infinity, q0 = Infinity, q1 = -Infinity;
    for (const [x, z] of H) { const p = x * ux + z * uz, q = -x * uz + z * ux; p0 = Math.min(p0, p); p1 = Math.max(p1, p); q0 = Math.min(q0, q); q1 = Math.max(q1, q); }
    const A = (p1 - p0) * (q1 - q0);
    if (!best || A < best.A - 1e-6) {
      const pc = (p0 + p1) / 2, qc = (q0 + q1) / 2;
      let a = (p1 - p0) / 2, b = (q1 - q0) / 2, tt = t;
      if (b > a) { [a, b] = [b, a]; tt += Math.PI / 2; }
      tt = ((tt + Math.PI / 2) % Math.PI + Math.PI) % Math.PI - Math.PI / 2;
      best = { A, cx: pc * ux - qc * uz, cz: pc * uz + qc * ux, t: tt, a, b };
    }
  }
  return best;
};

const els = new Map();
let osmBase = '';
for (const f of inputs) {
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  osmBase = [osmBase, j.osm3s?.timestamp_osm_base || ''].sort().pop();
  for (const e of j.elements) els.set(e.type + e.id, e);
}
const FIELD = /^(soccer|multi|futsal|baseball|running|athletics|softball|american_football|rugby)$/;
const schools = [], fields = [], edu = [], eduPts = [];
for (const e of [...els.values()].sort((a, b) => (a.type + a.id).localeCompare(b.type + b.id))) {
  const t = e.tags || {};
  if (e.type === 'node') { if (/^(school|university|college)$/.test(t.amenity)) eduPts.push(P(e)); continue; }
  const R = ringsOf(e);
  if (!R.length) continue;
  if (/^(school|university|college)$/.test(t.amenity)) { const bb = bbox(R.flat()); edu.push(bb); if (t.amenity === 'school') schools.push({ R, bb }); continue; }
  if (t.leisure === 'track' || (t.leisure === 'pitch' && (!t.sport || FIELD.test(t.sport)))) fields.push({ R, A: R.reduce((s, r) => s + area(r), 0), bb: bbox(R.flat()) });
}
const r1 = v => Math.round(v * 10) / 10;
const F = [];
for (const f of fields) {
  if (f.A < 600) continue;
  const cx = (f.bb[0] + f.bb[2]) / 2, cz = (f.bb[1] + f.bb[3]) / 2;
  const s = schools.find(s => cx > s.bb[0] - 15 && cx < s.bb[2] + 15 && cz > s.bb[1] - 15 && cz < s.bb[3] + 15 && dist(s.R, cx, cz) <= 15);
  if (!s) continue;
  const m = minRect(f.R.flat());
  F.push([r1(m.cx), r1(m.cz), Math.round(m.t * 1e4) / 1e4, r1(m.a), r1(m.b), r1((s.bb[0] + s.bb[2]) / 2), r1((s.bb[1] + s.bb[3]) / 2)]);
}
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
const out = {
  source: '© OpenStreetMap contributors, ODbL 1.0 — Overpass API, osm_base ' + osmBase,
  license: 'ODbL-1.0',
  rule: 'BLDG-B85: fields = leisure=track or leisure=pitch (sport none or soccer/multi/futsal/baseball/running/athletics/softball/american_football/rugby), area >= 600 m2, bbox centre within 15 m of an amenity=school polygon -> min-area rectangle [cx, cz, t, a, b, school cx, school cz]; edu = school/university/college polygon bboxes; eduPts = school/university/college nodes. World metres from manifest.origin, 0.1 m rounding.',
  fields: F.sort(cmp),
  edu: edu.map(b => b.map(r1)).sort(cmp),
  eduPts: eduPts.map(p => p.map(r1)).sort(cmp),
};
fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
console.log(`[osm-school-fields] fields ${F.length} · edu ${out.edu.length} · eduPts ${out.eduPts.length} → ${path.relative(ROOT, OUT)}`);
