// [BLDG-A] V89 regional bus terminals as vehicle hubs (lead: Gwangju U-Square 35.1600,126.8790 and the Dongdaegu complex transfer
// centre 35.8790,128.6280: bus bays with parked generic coaches, departure platforms, taxi stands). Main already had: V70 coach yards
// (block-yards) 135 to 150 m off the Gwangju terminal and none at Dongdaegu, rank taxis at both (term-veh, rest-veh), coaches calling at
// the terminal stops (traffic-ext/terminals.js). OSM maps the real departure platform at Gwangju (a strip round the south of the
// terminal building, the coach lot round it) and the Dongdaegu bus station area (part of it open ground in the chunks).
// Reads raw/osm/terminal-bays.json (--fetch: one OSM API v0.6 map call per site, User-Agent seoulworld-rpg-bake; Overpass not used;
// only the tags the bake reads are kept in raw, no names) and writes public/props/terminal-bays-data.js. Shapes are OSM (ODbL); what
// public/props/terminal-bays.js draws on them is generic and estimated (no names, no marks, no operator colours):
//   area: the ground the bays may use (Gwangju: the coach lot, amenity=parking; Dongdaegu: the bus station area, amenity=bus_station)
//   platform: the departure platform ring (public_transport=platform area), or null: the module lays out platform islands in the area
// Row: [id, area ring [x, z, ...], platform ring or null]
// Run: node scripts/bake-terminal-bays.mjs [--fetch] [--check]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/terminal-bays.json'), OUT = path.join(ROOT, 'public/props/terminal-bays-data.js');
const CHECK = process.argv.includes('--check'), FETCH = process.argv.includes('--fetch');
// [id, [south, west, north, east], area way, area tag (key=value), platform way or 0]
export const SITES = [
  ['gwangju-terminal', [35.1585, 126.8775, 35.1615, 126.8805], 1250660703, 'amenity=parking', 1025720986],
  ['dongdaegu-terminal', [35.8770, 128.6285, 35.8795, 128.6315], 468581498, 'amenity=bus_station', 0],
];

if (FETCH) {
  const out = {}, KEEP = new Set(['amenity', 'public_transport', 'area']);
  const get = async u => { const r = await fetch(u, { headers: { 'User-Agent': 'seoulworld-rpg-bake' } }); if (!r.ok) throw new Error(`[terminal-bays] OSM API ${r.status} ${u}`); const j = await r.json(); await new Promise(f => setTimeout(f, 1100)); return j.elements.map(e => ({ ...e, tags: e.tags && Object.fromEntries(Object.entries(e.tags).filter(([k]) => KEEP.has(k))) })); };
  for (const [id, [s, w, n, e]] of SITES) out[id] = await get(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${w},${s},${e},${n}`);
  fs.mkdirSync(path.dirname(RAW), { recursive: true });
  fs.writeFileSync(RAW, JSON.stringify({ fetched: new Date().toISOString(), sites: out }));
}
if (!fs.existsSync(RAW)) { console.log('[terminal-bays] raw/osm/terminal-bays.json missing (skipped; --fetch to get it)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const r1 = v => Math.round(v * 10) / 10;
const area = P => { let a = 0; for (let i = 0, n = P.length / 2; i < n; i++) { const j = (i + 1) % n; a += P[2 * i] * P[2 * j + 1] - P[2 * j] * P[2 * i + 1]; } return Math.abs(a / 2); };
const rows = [];
for (const [id, , aId, aTag, pId] of SITES) {
  const E = J.sites[id], N = new Map(E.filter(e => e.type === 'node').map(e => [e.id, e])), W = new Map(E.filter(e => e.type === 'way').map(e => [e.id, e]));
  const ring = wid => {
    const w = W.get(wid); if (!w) throw new Error(`[terminal-bays] ${id}: way ${wid} missing`);
    if (w.nodes[0] !== w.nodes[w.nodes.length - 1]) throw new Error(`[terminal-bays] ${id}: way ${wid} not closed`);
    return w.nodes.slice(0, -1).flatMap(i => toXZ(N.get(i).lat, N.get(i).lon)).map(r1);
  };
  const [k, v] = aTag.split('=');
  if (W.get(aId)?.tags?.[k] !== v) throw new Error(`[terminal-bays] ${id}: way ${aId} is not ${aTag}`);
  if (pId && W.get(pId)?.tags?.public_transport !== 'platform') throw new Error(`[terminal-bays] ${id}: way ${pId} is not a platform`);
  const A = ring(aId), P = pId ? ring(pId) : null;
  rows.push([id, A, P]);
  console.log(`[terminal-bays] ${id}: area ${A.length / 2} points (${Math.round(area(A))} m2), platform ${P ? `${P.length / 2} points (${Math.round(area(P))} m2)` : 'none (islands laid out)'}`);
}
const body = `// scripts/bake-terminal-bays.mjs output (do not edit by hand). OpenStreetMap contributors (ODbL), OSM API ${J.fetched.slice(0, 10)}; shapes only, no names\n// [id, area ring [x, z, ...], platform ring or null]\nexport const TERMINAL_BAYS = ${JSON.stringify(rows)};\n`;
if (CHECK) {
  if (fs.readFileSync(OUT, 'utf8') !== body) { console.log('[terminal-bays] public/props/terminal-bays-data.js is stale'); process.exit(1); }
  console.log('[terminal-bays] check ok');
} else { fs.writeFileSync(OUT, body); console.log(`[terminal-bays] wrote public/props/terminal-bays-data.js (${body.length} bytes)`); }
