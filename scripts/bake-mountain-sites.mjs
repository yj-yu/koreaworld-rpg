// [BLDG-A] V90 mountain sites (gpu-a shots-1215-j, terrain on): (1) Busan Hwangnyeongsan hwTop 35.1576,129.0826: a glass office-like tower
// near the summit with its base buried in the slope, where OSM maps the broadcast masts (the chunk building there: commercial kind,
// 36.5 m, glass by the procedural rule); (2) Mokpo Yudalsan: no rocks, no Nojeokbong outcrop, no pavilion, no stairs.
// Reads raw/osm/mountain-sites.json (--fetch: one OSM API v0.6 map call per site, User-Agent seoulworld-rpg-bake; Overpass not used; only
// the tags the bake reads are kept in raw, no names) and writes
//   public/props/mountain-sites-data.js: what public/props/mountain-sites.js draws (generic and estimated, no names, no marks)
//   public/props/mountain-sites-drop.js: what src/korea-stream.js changes in the regional chunk buildings there (small: it is bundled)
// Shapes are OSM (ODbL):
//   masts: man_made=mast, or man_made=tower with a communication / broadcast / radio / tv tower:type, in the site box
//   peaks: natural=peak nodes picked by id (summit rocks, an outcrop)
//   pavilions: amenity=shelter gazebo ways (building=yes, so the chunks hold them as plain boxes: dropped there, drawn as pavilions)
//   steps: highway=steps ways
//   paths: highway=path / footway ways within PATH_R m of the site's main peak (boulders along them)
// Drop rows: [x, z] a regional building whose footprint holds the point is left out (the pavilions). Lower rows: [x, z, r, h] a regional
// building whose middle is within r m and that is taller than h is made h m high and not glass (equipment houses by the masts, seated
// on their ground by the worker's base rule).
// Run: node scripts/bake-mountain-sites.mjs [--fetch] [--check]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/mountain-sites.json');
const OUT = path.join(ROOT, 'public/props/mountain-sites-data.js'), OUT2 = path.join(ROOT, 'public/props/mountain-sites-drop.js');
const CHECK = process.argv.includes('--check'), FETCH = process.argv.includes('--fetch');
// [id, [south, west, north, east], { peaks: [[node id, kind]] (kind 1 summit rocks, 2 outcrop), rocks: main peak node for the boulder paths }]
export const SITES = [
  ['busan-hwangnyeongsan', [35.1555, 129.0790, 35.1610, 129.0870], {}],
  ['daegu-apsan', [35.8215, 128.5765, 35.8265, 128.5825], {}],
  ['gwangju-mudeungsan', [35.1235, 126.9870, 35.1290, 126.9935], {}],
  ['mokpo-yudalsan', [34.7840, 126.3700, 34.7950, 126.3850], { peaks: [[2578986155, 1], [2578986157, 2]], rocks: 2578986155 }],
];
export const LOWER_R = 120, LOWER_H = 8, PATH_R = 700;

if (FETCH) {
  const out = {}, KEEP = new Set(['man_made', 'tower:type', 'natural', 'amenity', 'shelter_type', 'building', 'highway']);
  const get = async u => { const r = await fetch(u, { headers: { 'User-Agent': 'seoulworld-rpg-bake' } }); if (!r.ok) throw new Error(`[mountain-sites] OSM API ${r.status} ${u}`); const j = await r.json(); await new Promise(f => setTimeout(f, 1100)); return j.elements.map(e => ({ ...e, tags: e.tags && Object.fromEntries(Object.entries(e.tags).filter(([k]) => KEEP.has(k))) })); };
  for (const [id, [s, w, n, e]] of SITES) out[id] = await get(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${w},${s},${e},${n}`);
  fs.mkdirSync(path.dirname(RAW), { recursive: true });
  fs.writeFileSync(RAW, JSON.stringify({ fetched: new Date().toISOString(), sites: out }));
}
if (!fs.existsSync(RAW)) { console.log('[mountain-sites] raw/osm/mountain-sites.json missing (skipped; --fetch to get it)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const r1 = v => Math.round(v * 10) / 10;
const mid = P => { let x = 0, z = 0; for (let i = 0; i < P.length; i += 2) { x += P[i]; z += P[i + 1]; } return [x / (P.length / 2), z / (P.length / 2)]; };
const rows = [], drop = [], lower = [];
for (const [id, [s, w, n, e], o] of SITES) {
  const E = J.sites[id], N = new Map(E.filter(q => q.type === 'node').map(q => [q.id, q])), inBox = q => q.lat >= s && q.lat <= n && q.lon >= w && q.lon <= e;
  const pt = q => toXZ(q.lat, q.lon).map(r1);
  const line = q => q.nodes.map(i => N.get(i)).filter(Boolean).flatMap(pt);
  const masts = E.filter(q => q.type === 'node' && inBox(q) && (q.tags?.man_made === 'mast' || q.tags?.man_made === 'tower' && /commun|broadcast|radio|tv/.test(q.tags['tower:type'] || ''))).sort((a, b) => a.id - b.id).map(pt);
  const peaks = (o.peaks || []).map(([nid, kind]) => { const q = N.get(nid); if (q?.tags?.natural !== 'peak') throw new Error(`[mountain-sites] ${id}: node ${nid} is not a peak`); return [...pt(q), kind]; });
  const ways = E.filter(q => q.type === 'way').sort((a, b) => a.id - b.id);
  const pav = ways.filter(q => q.tags?.amenity === 'shelter' && q.tags.shelter_type === 'gazebo' && q.nodes[0] === q.nodes[q.nodes.length - 1]).map(q => line(q).slice(0, -2)).filter(P => { const [x, z] = mid(P); const la = O.lat - z / O.kz, lo = O.lon + x / O.kx; return la >= s && la <= n && lo >= w && lo <= e; });
  const steps = ways.filter(q => q.tags?.highway === 'steps').map(line).filter(P => P.length >= 4);
  let paths = [];
  if (o.rocks) { const [px, pz] = pt(N.get(o.rocks)); paths = ways.filter(q => q.tags?.highway === 'path' || q.tags?.highway === 'footway').map(line).filter(P => { for (let i = 0; i < P.length; i += 2) if (Math.hypot(P[i] - px, P[i + 1] - pz) < PATH_R) return true; return false; }); }
  if (!masts.length && !peaks.length) throw new Error(`[mountain-sites] ${id}: nothing found`);
  rows.push([id, masts, peaks, pav, steps, paths]);
  for (const [x, z] of masts) lower.push([x, z, LOWER_R, LOWER_H]);
  for (const P of pav) drop.push(mid(P).map(r1));
  console.log(`[mountain-sites] ${id}: masts ${masts.length}, peaks ${peaks.length}, pavilions ${pav.length}, steps ${steps.length}, paths ${paths.length}`);
}
const head = `// scripts/bake-mountain-sites.mjs output (do not edit by hand). OpenStreetMap contributors (ODbL), OSM API ${J.fetched.slice(0, 10)}; shapes only, no names\n`;
const body = head + `// [id, masts [[x, z]], peaks [[x, z, kind 1 summit rocks / 2 outcrop]], pavilion rings, steps lines, boulder path lines]\nexport const MOUNTAIN_SITES = ${JSON.stringify(rows)};\n`;
const body2 = head + `// regional chunk buildings (src/korea-stream.js): drop [x, z] = the footprint holding the point; lower [x, z, r, h] = middle within r m, taller than h\nexport const MOUNTAIN_DROP = ${JSON.stringify(drop)};\nexport const MOUNTAIN_LOWER = ${JSON.stringify(lower)};\n`;
if (CHECK) {
  for (const [f, b] of [[OUT, body], [OUT2, body2]]) if (fs.readFileSync(f, 'utf8') !== b) { console.log(`[mountain-sites] ${path.relative(ROOT, f)} is stale`); process.exit(1); }
  console.log('[mountain-sites] check ok');
} else { fs.writeFileSync(OUT, body); fs.writeFileSync(OUT2, body2); console.log(`[mountain-sites] wrote public/props/mountain-sites-data.js (${body.length} bytes), mountain-sites-drop.js (${body2.length} bytes)`); }
