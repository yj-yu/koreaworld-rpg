// Real walls of buildings outside Seoul: data/<place>/<area>.json -> public/data/building-colors.json. How to add a place: README.md
//   node scripts/regional-streets/build.mjs [place]            writes the entries, leaves every other entry as it is
//   node scripts/regional-streets/build.mjs --check            fails when the registry is behind the area files
//   node scripts/regional-streets/build.mjs --list X0 X1 Z0 Z1 the buildings of a box: centre, height, corners
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { merged } from '../snu-station/build.mjs';
import { inBox, near } from './buildings.mjs';
import { PLACES } from './places.mjs';
const root = new URL('../../', import.meta.url), FILE = new URL('public/data/building-colors.json', root), { origin } = JSON.parse(fs.readFileSync(new URL('public/chunks/manifest.json', root)));
/** One area entry -> one registry entry. Buildings here have no id: `at`, the mean of the corners, is the only key, so it must hit one building and no neighbour. */
export function entry(e, area, place) {
  const hits = near(e.at, 2.5);
  if (!hits.length || hits[0].d > .3) throw new Error(`${place}/${area} ${e.n}: no building stands at ${e.at}`);
  const [x, z] = hits[0].b.at;
  if (hits.some(q => q.b !== hits[0].b && Math.hypot(q.b.at[0] - x, q.b.at[1] - z) < 2)) throw new Error(`${place}/${area} ${e.n}: a neighbour shares its centre`);
  const out = { n: e.n, lat: +(origin.lat - z / origin.kz).toFixed(7), lon: +(origin.lon + x / origin.kx).toFixed(7), r: 2, wall: e.wall };
  for (const k of ['roof', 'accent']) if (e[k]) out[k] = e[k];
  out.style = e.style; out.detail = e.detail || [];
  for (const k of ['floors', 'bayWidth', 'windows', 'frontage', 'signFaces']) if (e[k]) out[k] = e[k];
  if (e.estimated?.length) out.estimated = e.estimated;
  out.area = place + '/' + area;
  return out;
}
export const registry = place => merged(place, PLACES[place].AREAS, `data/${place}/`, entry);
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [cmd, ...n] = process.argv.slice(2);
  if (cmd === '--list') for (const b of inBox(n.map(Number))) console.log(JSON.stringify({ at: b.at.map(v => +v.toFixed(1)), h: +(b.h8 / 8).toFixed(1), corners: b.pts.length / 2 }));
  else for (const place of cmd && cmd !== '--check' ? [cmd] : Object.keys(PLACES)) {
    const { text, n: count } = registry(place), same = text === fs.readFileSync(FILE, 'utf8');
    JSON.parse(text);
    if (!same && cmd === '--check') { console.error(`building-colors.json is behind data/${place}: run node scripts/regional-streets/build.mjs`); process.exit(1); }
    if (!same) fs.writeFileSync(FILE, text);
    console.log(place + ':', count, 'buildings', same ? '(unchanged)' : '(written)');
  }
}
