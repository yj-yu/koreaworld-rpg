// What a row of the source and the baked public/data/energy/power-plants.json must look like.
// Used by scripts/bake-power-plants.mjs before it writes and by tests/power-plants.mjs on the committed file.
import { SCHEMA, FUELS } from '../../public/energy/plants-core.js';

// South Korea with its islands, as scripts/fetch-renewables.py: leaves out Tsushima and Kyushu
export const inKorea = (lat, lon) => lat > 33 && lat < 38.7 && lon > 124.5 && lon < 132 && !(lat < 34.85 && lon > 128.95);

// Fuels the game takes from this source. Solar and wind stay out: the 17 parks and 12 farms upstream are a small part of what
// the solar and wind layers already hold from newer surveys (data/energy/solar-parks.json, turbines-*.csv).
export const KEPT_FUELS = Object.freeze(Object.keys(FUELS));
export const LEFT_OUT = Object.freeze(['Solar', 'Wind']);

// Problems of one parsed source row (scripts/lib/power-plants-csv.mjs readPlants), [] when it is sound
export function sourceProblems(p) {
  const bad = [];
  if (!/^[A-Z]{3}\d{7}$/.test(p.id || '')) bad.push('id');
  if (!p.name) bad.push('name');
  if (!KEPT_FUELS.includes(p.fuel) && !LEFT_OUT.includes(p.fuel)) bad.push('fuel ' + p.fuel);
  if (!(p.mw > 0 && p.mw < 10000)) bad.push('capacity ' + p.mw);
  if (!Number.isFinite(p.lat) || !Number.isFinite(p.lon) || !inKorea(p.lat, p.lon)) bad.push(`place ${p.lat},${p.lon}`);
  if (p.year != null && !(p.year >= 1900 && p.year <= 2021)) bad.push('year ' + p.year);
  if (p.gwh2017 != null && !(p.gwh2017 >= 0)) bad.push('generation ' + p.gwh2017);
  return bad;
}

const COLS = ['id', 'name', 'fuel', 'mw', 'lat', 'lon', 'sido', 'sgg', 'by', 'year', 'gwh2017'];

// Problems of the baked file, [] when it is sound
export function bakedProblems(doc) {
  const bad = [], need = (ok, what) => { if (!ok) bad.push(what); };
  need(doc?.schema === SCHEMA, 'schema');
  if (bad.length) return bad;
  need(/CC BY 4\.0/.test(doc.license), 'license');
  need(/World Resources Institute/.test(doc.attribution), 'attribution');
  need(/^https:\/\/github\.com\/wri\/global-power-plant-database\/blob\/[0-9a-f]{40}\//.test(doc.url), 'url pinned to a commit');
  need(doc.release === '1.3.0' && doc.vintage === 2021, 'release and vintage');
  need(doc.est === true && typeof doc.note === 'string' && doc.note.length > 40, 'estimate flag and note');
  need(doc.asOf?.ko && doc.asOf?.en && !/[가-힣]/.test(doc.asOf.en), 'asOf pair');
  need(Array.isArray(doc.sido) && doc.sido.length === 17, '17 provinces');
  need(Array.isArray(doc.fuels) && doc.fuels.every(f => KEPT_FUELS.includes(f)) && new Set(doc.fuels).size === doc.fuels.length, 'fuels');
  need(JSON.stringify(doc.cols) === JSON.stringify(COLS), 'cols');
  need(doc.leftOut && LEFT_OUT.every(f => Number.isInteger(doc.leftOut[f])), 'leftOut counts');
  const ids = new Set();
  for (const r of doc.plants || []) {
    const [id, name, fuel, mw, lat, lon, sido, sgg, by, year, gwh] = r, at = `${id}: `;
    need(r.length === COLS.length, at + 'length');
    need(!ids.has(id), at + 'twice'); ids.add(id);
    need(typeof name === 'string' && name && !/[가-힣]/.test(name), at + 'name');
    need(Number.isInteger(fuel) && fuel >= 0 && fuel < doc.fuels.length, at + 'fuel');
    need(mw > 0 && mw < 10000, at + 'mw');
    need(inKorea(lat, lon), at + 'place');
    need(Number.isInteger(sido) && sido >= 0 && sido < 17, at + 'sido');
    need(Number.isInteger(sgg) && typeof doc.sgg?.[sgg] === 'string', at + 'sgg');
    need(by === 0 || by === 1, at + 'by');
    need(year === 0 || (year >= 1900 && year <= 2021), at + 'year');
    need(gwh === null || gwh >= 0, at + 'gwh2017');
  }
  need(ids.size > 0, 'no plants');
  return bad;
}
