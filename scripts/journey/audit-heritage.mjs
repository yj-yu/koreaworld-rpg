// Offline cross-check against a separate KHS export and the 40 m game grid.
// Run node scripts/journey/audit-heritage.mjs from any working directory.
// A land cell is a coarse screen, not a guarantee of pedestrian access.
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { readCsv } from '../heritage-kr/csv.mjs';
import { pointGrid, toWorld } from '../heritage-kr/ground.mjs';
import { CITY_DATA } from '../../public/journey/city-data.js';
import { regionalPhotoRows } from '../../public/journey/photo-data.js';

const file = name => new URL('../../' + name, import.meta.url);
const json = name => JSON.parse(readFileSync(file(name)));
const clean = name => name.replace(/[\s\u00b7\u2027]/g, '');
const county = (province, name) => (province === '전남광주' ? '전남' : province) + ' ' + name;
const errors = [];
const issue = (name, why) => errors.push(name + ': ' + why);

// Compare class and number as well as the exact province and municipality.
// The old catalogue province digits can differ from the current province
// code after a change of jurisdiction or the relocation of a museum object.
const classes = { 11: '111', 12: '112', 13: '133', 15: '135', 23: '233', 31: '341', 79: '441' };
const register = new Map();
for (const r of readCsv(file('data/heritage/khs-sites.csv'))) {
  const key = county(r.province, r.county) + '/' + clean(r.name);
  if (!register.has(key)) register.set(key, []);
  register.get(key).push(r);
}
const catalogue = json('data/journey/heritage.json');
const centres = new Map(json('public/data/gov/korea-gov.json').units
  .map(u => [county(u.short, u.name), u]));
const ids = new Set(), locations = pointGrid(1000);
const cities = new Map(CITY_DATA.cities.map(c => [c.id, c]));
const supplemental = new Map();
for (const [city, id, name, , lat, lon] of regionalPhotoRows()) {
  if (supplemental.has(id)) issue(name, 'duplicate album ID ' + id);
  supplemental.set(id, { city, name, lat, lon });
}

// Each file contains one 16 km square. Read one tile at a time so the
// validator never holds the national land-cover mosaic in memory.
const tiles = new Map();
function addTarget(name, lat, lon) {
  const [x, z] = toWorld(lat, lon);
  const tx = Math.floor(x / 16000), tz = Math.floor(z / 16000);
  const key = tx + '_' + tz;
  if (!tiles.has(key)) tiles.set(key, []);
  tiles.get(key).push({
    name, i: Math.floor((x - tx * 16000) / 40), j: Math.floor((z - tz * 16000) / 40),
  });
  for (const [distance, other] of locations.near(x, z, 700)) {
    issue(name, 'photo radius overlaps ' + other + ' at ' + Math.round(distance) + ' m');
  }
  locations.add(x, z, name);
}

let cityCount = 0, remote = 0;
for (const [area, rows] of Object.entries(catalogue)) {
  const centre = centres.get(area);
  if (!centre || !cities.has(area)) issue(area, 'unknown municipality');
  for (const [id, name, lat, lon] of rows) {
    if (ids.has(id)) issue(name, 'duplicate catalogue ID ' + id);
    ids.add(id);
    const registered = register.get(area + '/' + clean(name)) || [];
    const matches = registered.filter(r =>
      Math.abs(r.lat - lat) <= 0.00000501 && Math.abs(r.lon - lon) <= 0.00000501 &&
      classes[r.kind_code] === id.slice(0, 3) && r.number.slice(2, 6) === id.slice(5, 9));
    if (matches.length !== 1) issue(area + ' ' + name, 'KHS location or number mismatch for ' + id);
    if (/초조본|십왕도|시왕상/.test(name)) issue(name, 'movable work used as a destination');
    const spot = cities.get(area)?.spots.find(s => s[2] === lat && s[3] === lon);
    const photo = supplemental.get('h' + id);
    if (photo && (photo.city !== area || photo.name !== name || photo.lat !== lat || photo.lon !== lon)) {
      issue(name, 'album label, county or location differs from its source');
    }
    if (spot && photo) issue(name, 'already a city discovery');
    if (spot) cityCount++;
    if (spot || photo) {
      // The reference point may be on another island. Do not transfer a
      // verified site to a different county just because it is closer.
      if (centre && Math.hypot((centre.lat - lat) * 111, (centre.lon - lon) * 89) > 20) remote++;
      addTarget(area + ' ' + name, lat, lon);
    }
  }
}
for (const [id, photo] of supplemental) {
  if (id.startsWith('o')) addTarget(photo.city + ' ' + photo.name, photo.lat, photo.lon);
  else if (!ids.has(id.slice(1))) issue(photo.name, 'unregistered source ID ' + id);
}
for (const [key, points] of tiles) {
  const bytes = inflateRawSync(readFileSync(file('public/korea/lc_' + key + '.bin')));
  if (bytes.readUInt32LE(0) !== 0x434c4b53 || bytes.readUInt16LE(4) !== 400 ||
      bytes.readUInt16LE(6) !== 40 || bytes.length < 160008) throw Error('Invalid land cover ' + key);
  for (const { name, i, j } of points) {
    if (bytes[8 + j * 400 + i] === 13) issue(name, 'water cell in ' + key);
  }
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Verified ${ids.size} KHS records, ${cityCount} city targets, ${supplemental.size} additional photos, ${remote} remote destinations across ${tiles.size} land-cover tiles.`);
}
