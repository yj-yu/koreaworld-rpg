// Rural journey arrivals near official township office stops. Only the
// measured centre and a conservative game radius go to the web client.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { nationalStops } from '../bus/lib.mjs';
import { createCityCore } from '../../public/journey/city-core.js';
import { boundaryTowns, registryName } from './country/town-boundaries.mjs';
import { segD, xz } from './korea-cells.mjs';

const read = name => JSON.parse(gunzipSync(readFileSync(
  new URL('../../data/places/' + name + '.json.gz', import.meta.url)), { maxOutputLength: 16e6 }));

// Check the complete boundary, including the last segment and any holes.
// Leave five metres for integer metre and microdegree coordinate rounding.
export function townRadius(x, z, polygons) {
  let distance = Infinity;
  for (const polygon of polygons) for (const ring of polygon) {
    let lon = 0, lat = 0, first, last;
    for (let i = 0; i < ring.length; i += 2) {
      lon += ring[i];
      lat += ring[i + 1];
      const point = xz(lon / 1e6, lat / 1e6);
      if (last) distance = Math.min(distance, segD(x, z, ...last, ...point));
      else first = point;
      last = point;
    }
    distance = Math.min(distance, segD(x, z, ...last, ...first));
  }
  if (!Number.isFinite(distance) || distance < 305) return 0;
  return Math.min(1500, 100 * Math.floor((distance - 5) / 100));
}

// A composite stop may also name a nearby school or village. Match a
// complete component rather than a substring or a bare 'town office'.
// The SGIS unit must supply the exact stem when a stop omits eup/myeon.
export function officeName(name, town) {
  if (/미정차|폐쇄|이전|\(구\)/.test(name)) return false;
  const parts = name.replace(/\s/g, '').split(/[.,]/);
  const offices = parts.filter(part => /사무소|행정복지센터/.test(part));
  if (offices.length !== 1) return false;
  const office = offices[0].replace(/(?:앞|건너|건너편|맞은편|입구|\[[동서남북]\]|\([가-힣]+(?:방면|방향)\))$/, '');
  return office === town + '사무소' || office === town + '행정복지센터' ||
    (town.length >= 3 && office === town.slice(0, -1) + '행정복지센터');
}

export function officeCentres(stops, at) {
  // Keep exact matches authoritative. A distant stop with a direction
  // suffix must neither shift an existing centre nor rescue ambiguous data.
  const groups = new Map(), variants = new Map();
  for (const { name, lat, lon } of stops) {
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !/사무소|행정복지센터/.test(name)) continue;
    const [x, z] = xz(lon, lat), key = at(x, z);
    const town = key?.split('|')[2];
    if (!town || !/[읍면]$/.test(town) || !officeName(name, town)) continue;
    const target = name === town + '행정복지센터' || name === town + '사무소' ? groups : variants;
    if (!target.has(key)) target.set(key, []);
    target.get(key).push([x, z]);
  }
  for (const [key, points] of variants) if (!groups.has(key)) groups.set(key, points);
  const centres = new Map();
  for (const [key, points] of groups) {
    const mean = i => Math.round(points.reduce((s, p) => s + p[i], 0) / points.length);
    const x = mean(0), z = mean(1);
    // Accept opposite platforms together. Do not guess between distant stops.
    if (points.some(([u, v]) => Math.hypot(u - x, v - z) > 150) || at(x, z) !== key) continue;
    centres.set(key, { x, z });
  }
  return centres;
}

export function townshipRows(cities) {
  const data = read('regional-areas'), labels = read('regional-town-parts');
  const at = boundaryTowns(data, labels);
  const offices = officeCentres(nationalStops(), at);
  const ids = new Map(cities.map((c, i) => [c.id, i]));
  const base = createCityCore({ cities }, (lat, lon) => xz(lon, lat));
  const rows = [];
  for (const [code, label, polygons] of data.districts) {
    let offset = 0;
    for (const [town, count] of labels.parts[code]) {
      const key = registryName(label, town), site = offices.get(key);
      const start = offset;
      offset += count;
      if (!site || base.cityAt(site.x, site.z)) continue;
      const [province, district] = key.split('|');
      const owner = ids.get(province) ?? ids.get(province + ' ' + district.split(' ')[0]);
      if (owner === undefined) throw Error('Unknown city for ' + key);
      const radius = townRadius(site.x, site.z, polygons.slice(start, offset));
      if (radius) rows.push([site.z, site.x, radius, owner]);
    }
  }
  // Retain exact signed metre coordinates. The radius needs four bits
  // in 100 m units and the existing city list fits in one unsigned byte.
  return rows.sort((a, b) => a[0] - b[0] || a[1] - b[1]).flatMap(([z, x, radius, city]) => {
    if (city > 255 || Math.abs(x) >= 2 ** 22 || Math.abs(z) >= 2 ** 26) throw Error('Township out of range');
    return [z * 16 + radius / 100, x * 256 + city];
  });
}
