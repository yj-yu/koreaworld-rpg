// Offline destinations for timed market errands. Relay stops are the game
// bus-stop positions, not the entrances of similarly named buildings.
// MOLIT/KOTSA, OpenStreetMap contributors via Overture (ODbL), SGIS via
// vuski/admdongkor (CC BY 4.0). See scripts/regional-relay/README.md.
// Libraries, parks and museums: data.go.kr, data/journey/outings/README.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { unpackPitches } from '../../public/fivedays/format.js';
import { CITY_DATA } from '../../public/journey/city-data.js';
import { createCityCore } from '../../public/journey/city-core.js';
import { D_MAX, D_MIN, OFFER_R, fairPage } from '../../public/journey/errand-core.js';
import { REGIONS } from '../../public/journey/regional-pass/relay/directory.js';
import { unpack } from '../../public/journey/regional-pass/outings-data.js';
import { villageLookup } from './fair-villages.mjs';

const file = path => new URL('../../public/' + path + '.json', import.meta.url);
const read = path => JSON.parse(readFileSync(file(path)));
const { origin } = read('chunks/manifest');
const project = (lat, lon) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];
const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const publicFacilities = new Set(['15013109', '15012890', '15017323']);

function publicStops() {
  const stops = new Map();
  function add(city, [name, en, lat, lon], bus) {
    if (bus) {
      if (/시장|장터|학교|초교|병원|유치원|어린이집|소방|119|경찰|요양|묘지/.test(name)) return;
      if (!/터미널|회관|도서관|행정복지|우체국|시청|군청|사무소|주민센터|정류|승강장|체육|박물관|미술관|공원|버스|광장|마을$|문화관|해수욕장|운동장/.test(name)) return;
    } else if (!/도서관|박물관|미술관|공원/.test(name)) return;
    const [x, z] = project(lat, lon).map(Math.round);
    if (!stops.has(city)) stops.set(city, []);
    if (bus && !/정류장|정류소|승강장/.test(name)) name += ' 정류장';
    if (bus && !/bus stop/i.test(en)) en += ' (bus stop)';
    stops.get(city).push({ x, z, name, en });
  }
  for (const region of REGIONS) {
    const pack = name => read('journey/regional-pass/' + name + '/' + region.id);
    for (const route of pack('relay/packs')) {
      const district = region.districts.find(d => d.id === route.district);
      for (const stop of route.stops) add(region.name + ' ' + district.name, stop, true);
    }
    const evidence = new URL('../../data/journey/outings/' + region.id + '.json', import.meta.url);
    const records = JSON.parse(readFileSync(evidence));
    const { routes } = unpack(region.id, pack('outings'));
    for (const [i, route] of routes.entries()) {
      const [id, ...refs] = records[i];
      if (id !== route.id || refs.length !== route.stops.length) throw Error('Check sources for ' + route.id);
      for (const [j, stop] of route.stops.entries()) {
        const [code, ref] = refs[j];
        if (!publicFacilities.has(code) || !ref) continue;
        // Linked outings visit two stops in each of two districts.
        const town = route.towns[route.theme === 'link' && j >= 2 ? 1 : 0];
        add(region.name + ' ' + town, stop, false);
      }
    }
  }
  return stops;
}

export function buildErrands() {
  const { markets } = read('data/country/fivedays');
  const { pitches } = read('data/country/fivedays-pitches');
  if (markets.length !== pitches.length) throw Error('Mismatched pitch list');
  const { cities } = createCityCore(CITY_DATA, project, {});
  const candidates = publicStops(), targets = {}, village = villageLookup();
  for (const [i, [name, location, , x, z]] of markets.entries()) {
    const [province, county, town] = location.split('|');
    const city = province + ' ' + county.split(' ')[0];
    const local = cities.find(c => c.id === city);
    const sites = unpackPitches(x, z, pitches[i][0]);
    if (!local || !sites.length) continue;
    // Preserve all previous choices. The player can be up to OFFER_R away
    // from any pitch, and different traders can turn up on different dates.
    if (local.spots.some(stop => stop.name !== name && sites.some(p => {
      const d = distance(p, stop);
      return d >= D_MIN - OFFER_R && d <= D_MAX + OFFER_R;
    }))) continue;
    const usable = (candidates.get(city) || []).filter(stop => sites.every(p => {
      const d = distance(p, stop);
      return d >= D_MIN + OFFER_R && d <= D_MAX - OFFER_R;
    }));
    const centre = { x, z };
    const best = usable.sort((a, b) => distance(centre, a) - distance(centre, b))[0] ||
      village(location, centre, sites);
    if (!best) continue;
    const key = ['fair', city, town, name].join('/');
    if (Object.hasOwn(targets, key)) throw Error('Duplicate market ' + key);
    targets[key] = [best.x, best.z, best.name, best.en];
  }
  return targets;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const targets = buildErrands();
  for (const [page, entries] of Object.entries(Object.groupBy(Object.entries(targets), ([key]) => fairPage(key)))) {
    const body = '{\n' + entries.map(([key, row]) =>
      JSON.stringify(key) + ':' + JSON.stringify(row)).join(',\n') + '\n}\n';
    const path = file('data/country/' + page);
    if (process.argv.includes('--check')) {
      if (readFileSync(path, 'utf8').replaceAll('\r', '') !== body) throw Error('Rebuild ' + page);
    } else writeFileSync(path, body);
    console.log(page, entries.length, 'market errands, gzip bytes', gzipSync(body).length);
  }
}
