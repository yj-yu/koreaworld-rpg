// [BLDG-A] V88 civic squares (gpu-a shots-1215-g Gwangju Chungjang-ro: the Asia Culture Center not seen from any spot; the 5.18 square in
// front of it, 35.1466,126.9196, an open stone square with no fountain and the old provincial hall a plain block). Reads
// raw/osm/civic-squares.json (--fetch: one OSM API v0.6 map call per site and the square relation, User-Agent seoulworld-rpg-bake;
// Overpass not used) and writes public/props/civic-squares-data.js. Shapes are OSM (ODbL); what public/props/civic-squares.js draws on
// them is generic and estimated (no names, no marks):
//   square: the outer ring of the site's square relation (highway=pedestrian area), closing point dropped
//   fountain: the site's fountain way ring (amenity=fountain)
//   hall: the hall building ring, and its front: the edge FRONT_MIN m or longer whose outward normal looks most toward the square's middle
// Row: [id, square ring [x, z, ...], fountain ring, hall ring, hall front edge index]
// Run: node scripts/bake-civic-squares.mjs [--fetch] [--check]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/civic-squares.json'), OUT = path.join(ROOT, 'public/props/civic-squares-data.js');
const CHECK = process.argv.includes('--check'), FETCH = process.argv.includes('--fetch');
// [id, [south, west, north, east], square relation, fountain way, hall way]
export const SITES = [['gwangju-518', [35.1452, 126.9178, 35.148, 126.9222], 19102230, 860571290, 535847782]];
export const FRONT_MIN = 10;

if (FETCH) {
  // only the tags the bake reads are kept in raw (no names or other OSM text)
  const out = {}, KEEP = new Set(['highway', 'amenity', 'building']);
  const get = async u => { const r = await fetch(u, { headers: { 'User-Agent': 'seoulworld-rpg-bake' } }); if (!r.ok) throw new Error(`[civic-squares] OSM API ${r.status} ${u}`); const j = await r.json(); await new Promise(f => setTimeout(f, 1100)); return j.elements.map(e => ({ ...e, tags: e.tags && Object.fromEntries(Object.entries(e.tags).filter(([k]) => KEEP.has(k))) })); };
  for (const [id, [s, w, n, e], rel] of SITES) out[id] = [...await get(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${w},${s},${e},${n}`), ...await get(`https://api.openstreetmap.org/api/0.6/relation/${rel}/full.json`)];
  fs.mkdirSync(path.dirname(RAW), { recursive: true });
  fs.writeFileSync(RAW, JSON.stringify({ fetched: new Date().toISOString(), sites: out }));
}
if (!fs.existsSync(RAW)) { console.log('[civic-squares] raw/osm/civic-squares.json missing (skipped; --fetch to get it)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const r1 = v => Math.round(v * 10) / 10;
const mid = P => { let x = 0, z = 0; for (let i = 0; i < P.length; i += 2) { x += P[i]; z += P[i + 1]; } return [x / (P.length / 2), z / (P.length / 2)]; };
const area2 = P => { let a = 0; for (let i = 0, n = P.length / 2; i < n; i++) { const j = (i + 1) % n; a += P[2 * i] * P[2 * j + 1] - P[2 * j] * P[2 * i + 1]; } return a; };
const rows = [];
for (const [id, , relId, fId, hId] of SITES) {
  const E = J.sites[id], N = new Map(E.filter(e => e.type === 'node').map(e => [e.id, e])), W = new Map(E.filter(e => e.type === 'way').map(e => [e.id, e]));
  const ring = wid => { const w = W.get(wid); if (!w) throw new Error(`[civic-squares] ${id}: way ${wid} missing`); let ids = w.nodes; if (ids[0] === ids[ids.length - 1]) ids = ids.slice(0, -1); return ids.flatMap(i => toXZ(N.get(i).lat, N.get(i).lon)).map(r1); };
  const rel = E.find(e => e.type === 'relation' && e.id === relId);
  if (rel?.tags?.highway !== 'pedestrian') throw new Error(`[civic-squares] ${id}: relation ${relId} missing or not a pedestrian area`);
  const outer = rel.members.find(m => m.role === 'outer' && m.type === 'way');
  if (W.get(fId)?.tags?.amenity !== 'fountain') throw new Error(`[civic-squares] ${id}: way ${fId} is not a fountain`);
  if (!W.get(hId)?.tags?.building) throw new Error(`[civic-squares] ${id}: way ${hId} is not a building`);
  const sq = ring(outer.ref), fo = ring(fId), ha = ring(hId), [sx, sz] = mid(sq), n = ha.length / 2, sg = area2(ha) > 0 ? 1 : -1;
  let fi = -1, best = -Infinity;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = ha[2 * i], az = ha[2 * i + 1], bx = ha[2 * j], bz = ha[2 * j + 1], L = Math.hypot(bx - ax, bz - az); if (L < FRONT_MIN) continue;
    // outward normal of a counter-clockwise (sg 1) ring in x, z is (dz, -dx) / L
    const nx = sg * (bz - az) / L, nz = -sg * (bx - ax) / L, mx = (ax + bx) / 2, mz = (az + bz) / 2, d = Math.hypot(sx - mx, sz - mz) || 1, c = (nx * (sx - mx) + nz * (sz - mz)) / d;
    if (c > best) { best = c; fi = i; }
  }
  if (fi < 0) throw new Error(`[civic-squares] ${id}: no hall edge of ${FRONT_MIN} m`);
  rows.push([id, sq, fo, ha, fi]);
  console.log(`[civic-squares] ${id}: square ${sq.length / 2} points, fountain ${fo.length / 2}, hall ${n} (front edge ${fi}, facing the square ${best.toFixed(2)})`);
}
const body = `// scripts/bake-civic-squares.mjs output (do not edit by hand). OpenStreetMap contributors (ODbL), OSM API ${J.fetched.slice(0, 10)}; shapes only, no names\n// [id, square ring [x, z, ...], fountain ring, hall ring, hall front edge index]\nexport const CIVIC_SQUARES = ${JSON.stringify(rows)};\n`;
if (CHECK) {
  if (fs.readFileSync(OUT, 'utf8') !== body) { console.log('[civic-squares] public/props/civic-squares-data.js is stale'); process.exit(1); }
  console.log('[civic-squares] check ok');
} else { fs.writeFileSync(OUT, body); console.log(`[civic-squares] wrote public/props/civic-squares-data.js (${body.length} bytes)`); }
