// [BLDG-A] V85 Yeosu Expo site (gpu-a shots-1215-b ex0 to ex4 34.7530,127.7460: no Expo, the park drawn as empty grass blocks).
// Reads raw/osm/expo-site.json (--fetch: one OSM API v0.6 map call per site, User-Agent seoulworld-rpg-bake; Overpass not used) and writes
// public/props/expo-site-data.js. Shapes are OSM (ODbL); everything drawn on them is generic and estimated, no names, no real marks:
//   park: the site's leisure=park ring; squares: place=square rings inside it; gardens: leisure=garden rings inside it; keep: building,
//     amenity=parking, leisure=pitch and natural=water rings with a point inside it, and mapped way lines with a point inside it (public/props/expo-site.js
//     plants and paves from these at runtime with expoGrid, the counts printed are its)
//   ring (estimated place, the real one is not mapped): RING_OUT m past the coastline point nearest to the site's ring building (the
//     building named in the site row, here the ticket building of the water show), seaward (away from that building); its face turned
//     to the site's main square
// Run: node scripts/bake-expo-site.mjs [--fetch] [--check]
import fs from 'node:fs';
import path from 'node:path';
import { expoGrid } from '../public/props/expo-site.js';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/expo-site.json'), OUT = path.join(ROOT, 'public/props/expo-site-data.js');
const CHECK = process.argv.includes('--check'), FETCH = process.argv.includes('--fetch');
// [id, [south, west, north, east], park way, ring building way, main square way]
export const SITES = [['yeosu-expo', [34.742, 127.742, 34.756, 127.756], 529495025, 1368050231, 541900362]];
export const RING_OUT = 20;

if (FETCH) {
  const out = {};
  for (const [id, [s, w, n, e]] of SITES) {
    const r = await fetch(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${w},${s},${e},${n}`, { headers: { 'User-Agent': 'seoulworld-rpg-bake' } });
    if (!r.ok) throw new Error(`[expo-site] ${id}: OSM API ${r.status}`);
    out[id] = (await r.json()).elements;
    await new Promise(f => setTimeout(f, 1100));
  }
  fs.mkdirSync(path.dirname(RAW), { recursive: true });
  fs.writeFileSync(RAW, JSON.stringify({ fetched: new Date().toISOString(), sites: out }));
}
if (!fs.existsSync(RAW)) { console.log('[expo-site] raw/osm/expo-site.json missing (skipped; --fetch to get it)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const r1 = v => Math.round(v * 10) / 10;
const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const area = P => { let a = 0; for (let i = 0, n = P.length / 2; i < n; i++) { const j = (i + 1) % n; a += P[2 * i] * P[2 * j + 1] - P[2 * j] * P[2 * i + 1]; } return Math.abs(a / 2); };
const mid = P => { let x = 0, z = 0; for (let i = 0; i < P.length; i += 2) { x += P[i]; z += P[i + 1]; } return [x / (P.length / 2), z / (P.length / 2)]; };
const bbox = P => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } return [x0, z0, x1, z1]; };

const rows = [], stats = [];
for (const [id, , parkWay, ringBld, mainSq] of SITES) {
  const E = J.sites[id]; if (!E) throw new Error(`[expo-site] ${id}: not in the raw file (--fetch)`);
  const N = new Map(), W = new Map();
  for (const e of E) if (e.type === 'node') N.set(e.id, toXZ(e.lat, e.lon)); else if (e.type === 'way') W.set(e.id, e);
  const flat = w => w.nodes.map(i => N.get(i)).filter(Boolean).flat();
  const ring = w => { const f = flat(w); if (w.nodes[0] === w.nodes.at(-1)) f.length -= 2; return f; };
  const closed = w => w.nodes.length > 3 && w.nodes[0] === w.nodes.at(-1);
  for (const k of [parkWay, ringBld, mainSq]) if (!W.has(k)) throw new Error(`[expo-site] ${id}: way ${k} missing`);
  const park = ring(W.get(parkWay)), [px0, pz0, px1, pz1] = bbox(park);
  const inPark = f => { const [x, z] = mid(f); return pip(x, z, park); };
  // a shape touches the park when one of its points is inside the park ring (the box test first)
  const touch = f => { for (let i = 0; i < f.length; i += 2) if (f[i] > px0 && f[i] < px1 && f[i + 1] > pz0 && f[i + 1] < pz1 && pip(f[i], f[i + 1], park)) return true; return false; };
  const ways = [...W.values()], tg = w => w.tags || {};
  const squares = ways.filter(w => closed(w) && tg(w).place === 'square' && inPark(ring(w))).map(ring);
  const gardens = ways.filter(w => closed(w) && tg(w).leisure === 'garden' && inPark(ring(w))).map(ring);
  const keep = ways.filter(w => closed(w) && (tg(w).building || tg(w).amenity === 'parking' || tg(w).leisure === 'pitch' || tg(w).natural === 'water') && touch(ring(w))).map(ring);
  const lines = ways.filter(w => tg(w).highway && !closed(w) && touch(flat(w))).map(flat);
  // ring: coastline point nearest the ring building, RING_OUT m on, away from it; face to the main square
  const [bx, bz] = mid(ring(W.get(ringBld)));
  let best = null;
  for (const w of ways) if (tg(w).natural === 'coastline') for (const i of w.nodes) { const p = N.get(i); if (!p) continue; const d = Math.hypot(p[0] - bx, p[1] - bz); if (!best || d < best.d) best = { d, x: p[0], z: p[1] }; }
  if (!best) throw new Error(`[expo-site] ${id}: no coastline`);
  const ux = (best.x - bx) / best.d, uz = (best.z - bz) / best.d, rx = best.x + ux * RING_OUT, rz = best.z + uz * RING_OUT;
  const [sx, sz] = mid(ring(W.get(mainSq))), yaw = Math.round(Math.atan2(sx - rx, sz - rz) * 180 / Math.PI);
  const row = [id, park.map(r1), squares.map(P => P.map(r1)), gardens.map(P => P.map(r1)), keep.map(P => P.map(r1)), lines.map(L => L.map(r1)), [r1(rx), r1(rz), yaw]];
  rows.push(row);
  const n = { pave: 0, shrub: 0, tree: 0 }; for (const g of expoGrid(row, -Infinity, -Infinity, Infinity, Infinity)) n[['pave', 'shrub', 'tree'][g[3]]]++;
  stats.push(`${id}: park ${Math.round(area(park))} m2, ${squares.length} squares ${Math.round(squares.reduce((s, P) => s + area(P), 0))} m2 -> ${n.pave} paving tiles, ${gardens.length} gardens ${Math.round(gardens.reduce((s, P) => s + area(P), 0))} m2 -> ${n.shrub} shrubs, ${n.tree} trees, ${keep.length} kept rings, ${lines.length} way lines, ring ${best.d.toFixed(0)} m + ${RING_OUT} m from the show building, ${Math.hypot(sx - rx, sz - rz).toFixed(0)} m from the main square`);
}
const body = `// scripts/bake-expo-site.mjs output (do not edit by hand). OSM (ODbL) park, square, garden, building, car park, pitch, water, way and\n`
  + `// coastline shapes; the paving, planting and the ring's place are generic and estimated. EXPO_SITES [id, park ring, square rings,\n`
  + `// garden rings, kept rings, way lines (each flat [x, z, ...]), ring [x, z, yaw deg]] (0.1 m)\n`
  + `export const EXPO_SITES = ${JSON.stringify(rows)};\n`;
if (CHECK) { const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''; if (cur !== body) { console.error('[expo-site] --check: public/props/expo-site-data.js differs from the bake'); process.exit(1); } console.log('[expo-site] --check ok'); }
else fs.writeFileSync(OUT, body);
console.log(`[expo-site] ${stats.join('; ')} -> ${(body.length / 1024).toFixed(1)} KB`);
