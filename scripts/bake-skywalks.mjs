// [BLDG-A] V87 river skywalks (gpu-a shots-1215-e Chuncheon Soyang riverside 37.8933 to 37.8938, 127.7238 to 127.7273: no glass-floor
// walkway over the river, no statue). Reads raw/osm/skywalks.json (--fetch: one OSM API v0.6 map call per site, User-Agent
// seoulworld-rpg-bake; Overpass not used) and writes public/props/skywalks-data.js. Shapes and points are OSM (ODbL); what
// public/props/skywalks.js draws on them is generic and estimated (glass deck, steel frame, rails, piers, a plain plinth with an abstract
// figure, no likeness, no names, no marks):
//   deck: the outline of the site's man_made=bridge area way (deck and the round viewpoint at its end), closing point dropped
//   land: the outline vertex farthest from the site's viewpoint node (the bank end: no rail across it)
//   view: the viewpoint node
//   statue: the site's statue node (tourism=artwork, artwork_type=statue), its place only
// Row: [id, deck ring [x, z, ...], land [x, z], view [x, z], statue [x, z]]
// Run: node scripts/bake-skywalks.mjs [--fetch] [--check]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/skywalks.json'), OUT = path.join(ROOT, 'public/props/skywalks-data.js');
const CHECK = process.argv.includes('--check'), FETCH = process.argv.includes('--fetch');
// [id, [south, west, north, east], deck way, viewpoint node, statue node]
export const SITES = [['soyang', [37.892, 127.7225, 37.895, 127.7285], 853698175, 9706460617, 919337278]];

if (FETCH) {
  const out = {};
  for (const [id, [s, w, n, e]] of SITES) {
    const r = await fetch(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${w},${s},${e},${n}`, { headers: { 'User-Agent': 'seoulworld-rpg-bake' } });
    if (!r.ok) throw new Error(`[skywalks] ${id}: OSM API ${r.status}`);
    out[id] = (await r.json()).elements;
    await new Promise(f => setTimeout(f, 1100));
  }
  fs.mkdirSync(path.dirname(RAW), { recursive: true });
  fs.writeFileSync(RAW, JSON.stringify({ fetched: new Date().toISOString(), sites: out }));
}
if (!fs.existsSync(RAW)) { console.log('[skywalks] raw/osm/skywalks.json missing (skipped; --fetch to get it)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const r1 = v => Math.round(v * 10) / 10;
const rows = [];
for (const [id, , deckId, viewId, statueId] of SITES) {
  const E = J.sites[id], N = new Map(E.filter(e => e.type === 'node').map(e => [e.id, e]));
  const w = E.find(e => e.type === 'way' && e.id === deckId);
  if (!w || w.tags?.man_made !== 'bridge') throw new Error(`[skywalks] ${id}: deck way ${deckId} missing or not man_made=bridge`);
  let ids = w.nodes; if (ids[0] === ids[ids.length - 1]) ids = ids.slice(0, -1);
  const ring = ids.flatMap(i => toXZ(N.get(i).lat, N.get(i).lon)).map(r1);
  const pt = nid => { const n = N.get(nid); if (!n) throw new Error(`[skywalks] ${id}: node ${nid} missing`); return toXZ(n.lat, n.lon).map(r1); };
  const view = pt(viewId), sn = N.get(statueId);
  if (sn?.tags?.artwork_type !== 'statue') throw new Error(`[skywalks] ${id}: node ${statueId} is not a statue`);
  let land = null, best = -1;
  for (let i = 0; i < ring.length; i += 2) { const d = Math.hypot(ring[i] - view[0], ring[i + 1] - view[1]); if (d > best) { best = d; land = [ring[i], ring[i + 1]]; } }
  rows.push([id, ring, land, view, pt(statueId)]);
  console.log(`[skywalks] ${id}: deck ${ring.length / 2} points, ${best.toFixed(0)} m from the bank end to the viewpoint`);
}
const body = `// scripts/bake-skywalks.mjs output (do not edit by hand). OpenStreetMap contributors (ODbL), OSM API ${J.fetched.slice(0, 10)}; shapes and points only, no names\n// [id, deck ring [x, z, ...], land [x, z], view [x, z], statue [x, z]]\nexport const SKYWALKS = ${JSON.stringify(rows)};\n`;
if (CHECK) {
  if (fs.readFileSync(OUT, 'utf8') !== body) { console.log('[skywalks] public/props/skywalks-data.js is stale'); process.exit(1); }
  console.log('[skywalks] check ok');
} else { fs.writeFileSync(OUT, body); console.log(`[skywalks] wrote public/props/skywalks-data.js (${body.length} bytes)`); }
