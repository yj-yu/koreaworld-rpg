// Offline candidates only. A source row is a reference point, never an
// entrance, an opening-hours guarantee or permission to enter private land.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mapKey, registeredPoints } from './portal-map.mjs';
import { collectMuseums } from '../journey/museum-source.mjs';
import { toWorld } from '../heritage-kr/ground.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { restricted } from '../journey/district-walk-choose.mjs';
import { metres } from '../regional-relay/districts.mjs';
import { REGIONS } from '../../public/journey/regional-pass/relay/directory.js';
import { usableName } from './points.mjs';

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
const json = path => JSON.parse(read(path));

const root = fileURLToPath(new URL('../../',import.meta.url));

function* markets(catalog) {
  const group = json('data/places/portal-regions.json').groups.traditional;
  if (group.url !== 'https://www.data.go.kr/data/15012894/standard.do' ||
      group.license !== '이용허락범위 제한 없음' || group.dates.join('/') !== '2026-11-09/2026-11-09') {
    throw Error('Review market source and dates');
  }
  const mapped = registeredPoints(root,catalog,'traditional');
  for (const [name,lat,lon] of group.rows) {
    const [x,z] = toWorld(lat,lon);
    if (mapped.has(mapKey(name,x,z))) yield { kind:'traditional', name, lat, lon };
  }
}

function* sources(lookup,terrain) {
  const catalog = json('public/app-ext/regional-index.json');
  for (const {name,lat,lon} of collectMuseums(root,{lookup,terrain,catalog})) {
    yield { kind:'museum', name, lat, lon };
  }
  yield* markets(catalog);
  for (const region of REGIONS) {
    const file = region.id === 'jj' ? 'jeju' : region.id;
    const data = json('public/data/heritage-local/' + file + '.json');
    if (data.v !== 1 || data.province !== region.name) throw Error('Unexpected heritage pack');
    for (const [, county, name, type, lat, lon] of data.rows) {
      if (type !== 'tomb') yield { kind: 'heritage', name, lat, lon, county, province: region.id };
    }
  }
}

export function collectCulture(lookup, land, rows = sources(lookup,land)) {
  const result = new Map();
  for (const { kind, name, lat, lon, county, province } of rows) {
    if (!usableName(name) || restricted.test(name) ||
        /미개장|미운영|공사중|예정|임시|휴업|폐업|휴관/.test(name.replace(/\s+/g, ''))) continue;
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat <= 33 || lat >= 39 || lon <= 124 || lon >= 132) continue;
    const center = lookup({ lat, lon });
    if (!center || (county && (center.name !== county || center.region !== province))) continue;
    const [x, z] = toWorld(lat, lon);
    if (!land(x, z) || groundAt(x, z).some(v => v === 13 || v === 255)) continue;
    const point = { district: center.id, kind, name, lat, lon, x, z };
    const group = result.get(center.id) || [];
    if (group.some(p => metres(p, point) < (p.name === name ? 250 : 40))) continue;
    group.push(point);
    result.set(center.id, group);
  }
  return result;
}
