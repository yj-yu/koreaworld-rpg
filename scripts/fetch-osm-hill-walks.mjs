#!/usr/bin/env node
// [BLDG-B] City hill park trails (public/props/hill-walks.json, scripts/bake-hill-walks.mjs): OSM (ODbL) foot paths and steps
//   (highway footway, path, steps, pedestrian) inside the AREAS circles from Overpass, written to raw/osm/hill-walks-korea.json
//   (gitignored). Names are not stored.
//   node scripts/fetch-osm-hill-walks.mjs [--set village|river]
// [BLDG-B] --set river: river walks of a city (RIVER_AREAS; foot paths and cycleways, the walk by the water) to
//   raw/osm/river-walks-korea.json (scripts/bake-hill-walks.mjs --set river)
// [BLDG-B] --set village: the lanes of a folk village (VILLAGE_AREAS; also service, track and small road ways: the lanes are the walks)
//   to raw/osm/village-walks-korea.json (scripts/bake-hill-walks.mjs --set village)
// [BLDG-B] --set park: the walks of a city garden park (PARK_AREAS; foot paths, steps and cycleways) and the park's outline (the outer
//   rings of its OSM multipolygon relation, joined) to raw/osm/park-walks-korea.json (scripts/bake-hill-walks.mjs --set park)
import fs from 'node:fs';
// [id, lat, lon, radius m]: ESTIMATED circle round a park's trails (public/npc/regional-crowd.js HILL_WALKS holds the same circles).
//   Yudalsan, Mokpo: gpu-a shots-1214-y yd0/yd1/yd4 near 34.7880,126.3780, 2026-12-13
export const AREAS = [['yudalsan', 34.7905, 126.3745, 700]];
// Hahoe folk village, Andong: gpu-a shots-1215-a hh0 to hh4 near 36.5390,128.5180, 2026-12-13 (public/npc/regional-crowd.js VISIT_SITES)
export const VILLAGE_AREAS = [['hahoe', 36.5394, 128.5175, 450]];
// Soyang river walk, Chuncheon (the Soyanggang Skywalk, OSM way 853698175): lead request 2026-12-13, 37.8950,127.7200
export const RIVER_AREAS = [['soyang', 37.8950, 127.7210, 800]];
// Taehwagang National Garden, Ulsan (OSM relation 11313014 leisure=park, ODbL): gpu-a shots-1215-h th0 to th4 near 35.5480,129.2980,
//   2026-12-13. [id, lat, lon, radius m (the circle round the outline), relation id]
export const PARK_AREAS = [['taehwa', 35.5490, 129.2915, 1900, 11313014]];
const SET = process.argv.includes('--set') ? process.argv[process.argv.indexOf('--set') + 1] : '', VIL = SET === 'village', RIV = SET === 'river', PRK = SET === 'park', SEL = VIL ? VILLAGE_AREAS : RIV ? RIVER_AREAS : PRK ? PARK_AREAS : AREAS;
const HW = VIL ? 'footway|path|steps|pedestrian|service|track|living_street|residential|unclassified|tertiary' : RIV || PRK ? 'footway|path|steps|pedestrian|cycleway' : 'footway|path|steps|pedestrian';
const q = '[out:json][timeout:120];\n(' + SEL.map(([, la, lo, r, rel]) => `way["highway"~"^(${HW})$"](around:${r},${la},${lo});` + (rel ? `rel(${rel});` : '')).join('') + (PRK ? ');\nout geom;' : ');\nout geom tags;');
// (park: 'out geom' keeps a relation's members, which 'out geom tags' drops)
let j = null;
for (let round = 0; round < 5 && !j; round++) {
  if (round) await new Promise(r => setTimeout(r, 60000));
  for (const u of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
    const r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'seoulworld-rpg-bake/1.0' } }).catch(e => ({ ok: false, status: String(e) }));
    if (!r.ok) { console.log(u, r.status); continue; }
    const t = await r.text(); let v = null;
    try { v = JSON.parse(t); } catch { console.log(u, 'not JSON:', t.slice(0, 160).replace(/\s+/g, ' ')); continue; }
    if (v.elements?.length > 10) { j = v; break; }
    console.log(u, 'too few elements', v.elements?.length);
  }
}
if (!j) process.exit(1);
const walks = [];
// [BLDG-B] --set park: each relation's outer member ways joined end to end into closed rings [[lon, lat], ...]
const outlines = {};
for (const [id, , , , rel] of PRK ? SEL : []) {
  const R = j.elements.find(e => e.type === 'relation' && e.id === rel); if (!R) { console.log('no relation', rel); process.exit(1); }
  const segs = R.members.filter(m => m.role === 'outer' && m.geometry?.length > 1).map(m => m.geometry.map(p => [+p.lon.toFixed(6), +p.lat.toFixed(6)])), rings = [], eq = (a, b) => a[0] === b[0] && a[1] === b[1];
  while (segs.length) {
    const cur = segs.shift();
    for (let go = 1; go && !eq(cur[0], cur[cur.length - 1]);) { go = 0; for (let i = 0; i < segs.length; i++) { const s = segs[i]; if (eq(s[0], cur[cur.length - 1]) || eq(s[s.length - 1], cur[cur.length - 1])) { cur.push(...(eq(s[0], cur[cur.length - 1]) ? s : [...s].reverse()).slice(1)); segs.splice(i, 1); go = 1; break; } } }
    if (eq(cur[0], cur[cur.length - 1]) && cur.length > 3) rings.push(cur);
  }
  outlines[id] = rings;
}
for (const e of j.elements) if (e.type === 'way' && e.geometry?.length > 1) walks.push({ id: 'w' + e.id, hw: e.tags.highway, g: e.geometry.map(p => [+p.lon.toFixed(6), +p.lat.toFixed(6)]) });
walks.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
fs.mkdirSync('raw/osm', { recursive: true });
const RAWF = VIL ? 'raw/osm/village-walks-korea.json' : RIV ? 'raw/osm/river-walks-korea.json' : PRK ? 'raw/osm/park-walks-korea.json' : 'raw/osm/hill-walks-korea.json';
fs.writeFileSync(RAWF, JSON.stringify({ copyright: j.osm3s?.copyright, timestamp: j.osm3s?.timestamp_osm_base, areas: SEL, walks, ...(PRK ? { outlines } : {}) }));
console.log(`[fetch-osm-hill-walks] walkways ${walks.length} -> ${RAWF}`);
