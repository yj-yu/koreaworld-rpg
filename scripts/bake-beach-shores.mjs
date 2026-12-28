// The beaches of the mainland (data/beaches/beaches.json: name, place, opening days) laid along the sand of the land cover.
//   Reads public/korea/lc_*.bin (ESA WorldCover 2021, CC BY 4.0), writes public/data/country/beaches.json. A beach whose place has no sand beside open sea within
//   reach is an error: the place is wrong. Two beaches on one strand share it at the middle between their places.
//   A beach that public/beach/ draws is left out (lib/beaches/handover.mjs), so run this again when a site is added there.
//   node scripts/bake-beach-shores.mjs [--check] [--list]
import fs from 'node:fs';
import path from 'node:path';
import { toXZ } from './lib/beaches/cover.mjs';
import { anchoredShore, takenBy, theirs } from './lib/beaches/handover.mjs';
import { trace, widthAt } from './lib/beaches/trace.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/data/country/beaches.json');
const REACH = 120; // metres from the given place to the sand
const LONGEST = 4000;
const SHORTEST = 60;

const { seasons, beaches } = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/beaches/beaches.json'), 'utf8'));
// the models that some beaches have already (beach-*.glb and others beside the sand): nothing else is put on their ground
const MODELS = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8')).heroLandmarks.filter(h => h.kr && Number.isFinite(h.lat))
  .map(h => [...toXZ(h.lat, h.lon), h.exclusionRadius || 10]);
const BESIDE = 130; // metres from the water line
const keepOf = L => MODELS.filter(([x, z, r]) => L.some(p => Math.hypot(p[0] - x, p[1] - z) < BESIDE + r)).map(m => m.map(Math.round));

const at = beaches.map(b => toXZ(...b.at));

// as a site of public/beach/ has them: public/beach/season.js reads both
const season = ({ open, close, hours, late }) => ({
  open: [open, close], hours: hours || [9, 18], ...(hours ? {} : { guess: 1 }), ...(late ? { late } : {}),
});

const median = L => [...L].sort((a, b) => a - b)[L.length >> 1];
const wrong = [];
const sites = await theirs();
// OpenStreetMap contributors (ODbL 1.0). Only explicit, named outlines can
// qualify for partial handover. No polygons are needed in the client.
const outlines = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/osm-bathing-areas.json'), 'utf8')).sites;
const recovered = [];
const left = [];
const rows = beaches.flatMap((b, n) => {
  const [x, z] = at[n];
  const own = (a, c) => {
    const d = Math.hypot(a - x, c - z);
    return at.every(([u, v], k) => k === n || Math.hypot(a - u, c - v) >= d);
  };
  const t = trace(x, z, { reach: REACH, long: b.length, most: b.length || LONGEST / 2, keep: own });
  if (!t?.line) {
    wrong.push(`${b.id}: ${t ? 'too little' : 'no'} sand beside the sea within ${REACH} m`);
    return [];
  }
  let L = t.line;
  const other = takenBy(sites, L);
  if (b.outline) {
    const polygon = outlines.find(s => s.id === b.outline);
    if (!polygon?.name?.startsWith(b.name) || polygon.polygons.length !== 1 || polygon.polygons[0].length !== 1) {
      throw new Error(`${b.id}: check mapped shore ${b.outline}`);
    }
    const ring = polygon.polygons[0][0].map(([lon, lat]) => toXZ(lat, lon));
    L = anchoredShore(L, [x, z], ring, sites);
  }
  if ((other && !b.outline) || !L.length) {
    if (!other) throw new Error(`${b.id}: no connected shore at ${b.outline}`);
    left.push(`${b.id} (${other.id})`);
    return [];
  }
  const widths = L.slice(1).map((p, i) => {
    const [dx, dz] = [p[0] - L[i][0], p[1] - L[i][1]];
    const l = Math.hypot(dx, dz) || 1;
    return widthAt(p[0], p[1], dz / l, -dx / l);
  });
  const long = (L.length - 1) * 20;
  if (long < SHORTEST) wrong.push(`${b.id}: only ${long} m of sand`);
  // corner first, then steps: a third of the size
  const steps = L.flatMap((p, i) => (i ? [p[0] - L[i - 1][0], p[1] - L[i - 1][1]] : p));
  const row = { id: b.id, name: b.name, ...(b.season === 'none' ? {} : { season: b.season }), wide: b.width || Math.max(20, median(widths)), ...(b.tags ? { tags: b.tags } : {}), ...(keepOf(L).length ? { keep: keepOf(L) } : {}), line: steps };
  if (!b.outline) return [row];
  // Preserve existing beach indices, used as the seed of actors and walks.
  recovered.push(row);
  return [];
});
rows.push(...recovered);
if (wrong.length) {
  console.error(wrong.join('\n'));
  process.exit(1);
}

const used = new Set(rows.map(r => r.season));
const text = `{"source": "scripts/bake-beach-shores.mjs: days data/beaches/beaches.json; shore lines ESA WorldCover 2021 (CC BY 4.0), estimated from cells of 40 m; selected extents OpenStreetMap contributors (ODbL 1.0)",
"seasons": {
${Object.entries(seasons).filter(([k]) => used.has(k)).map(([k, s]) => `${JSON.stringify(k)}: ${JSON.stringify(season(s))}`).join(',\n')}
},
"beaches": [
${rows.map(r => JSON.stringify(r)).join(',\n')}
]}
`;
if (process.argv.includes('--check')) {
  if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== text) {
    console.error('[beach shores] public/data/country/beaches.json is out of date');
    process.exit(1);
  }
} else fs.writeFileSync(OUT, text);
const metres = rows.map(r => (r.line.length / 2 - 1) * 20);
console.log(`[beach shores] ${rows.length} beaches, ${(metres.reduce((a, b) => a + b) / 1000).toFixed(1)} km of sand, ${(text.length / 1024).toFixed(0)} KB, ${left.length} left to public/beach`);
if (process.argv.includes('--list')) {
  rows.forEach((r, i) => console.log(r.id, metres[i], 'm long,', r.wide, 'm wide'));
  console.log('left to public/beach:', left.join(', '));
}
