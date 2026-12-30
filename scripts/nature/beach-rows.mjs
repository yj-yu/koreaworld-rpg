// Build time only. These are the sand anchors used for mainland scenery,
// not swimming directions or claims that the beach is open. Geodata and
// credits: data/beaches/README.md (ESA WorldCover, OSM and bus stops).
import { readFileSync } from 'node:fs';
import { loadAreas } from '../regional-services/areas.mjs';
import { O } from '../lib/korea-cells.mjs';

const read = path => JSON.parse(readFileSync(new URL('../../' + path, import.meta.url)));
const stem = name => name.replace(/\s/g, '').replace(/(해수욕장|해변)$/, '');

// A municipality may contain wards. Nature search groups the wards under
// their city. Require an exact, existing province + municipality pair.
const provinces = {
  강원: '강원특별자치도', 경기: '경기도', 경남: '경상남도', 경북: '경상북도',
  전북: '전북특별자치도', 전남광주: '전남광주통합특별시', 충남: '충청남도',
  부산: '부산광역시', 울산: '울산광역시', 인천: '인천광역시',
};

function nearShore(line, x, z) {
  let a = 0, b = 0;
  for (let i = 0; i < line.length; i += 2) {
    a += line[i];
    b += line[i + 1];
    if (Math.hypot(a - x, b - z) <= 100) return true;
  }
  return false;
}

export function beachRows(rows) {
  const source = read('data/beaches/beaches.json').beaches;
  const baked = new Map(read('public/data/country/beaches.json').beaches.map(b => [b.id, b]));
  const regions = new Set(rows.map(([, , p, d]) => p + ' ' + d));
  const areas = loadAreas();
  const beaches = rows.filter(r => r[4] === 'beach');
  const additions = [];
  for (const {id, name, at: [lat, lon]} of source) {
    const coast = baked.get(id);
    if (!coast || coast.name !== name) continue;
    const x = (lon - O.lon) * O.kx, z = (O.lat - lat) * O.kz;
    const [province, district] = areas.names[areas.at(x, z)].split(' ');
    const pName = provinces[province];
    if (!pName || !regions.has(pName + ' ' + district) || !nearShore(coast.line, x, z)) continue;

    // Keep the original OSM entry even when its centroid is far from
    // the sand anchor. A shore with a nearby feature needs no second pin.
    const latitude = Math.round(lat * 1e5), longitude = Math.round(lon * 1e5);
    const covered = beaches.some(([other, , p, d, , a, b]) =>
      (p === pName && d === district && stem(other) === stem(name)) ||
      Math.hypot((a - latitude) * O.kz, (b - longitude) * O.kx) <= 500 * 1e5);
    if (covered) continue;
    const row = [name + '해변', '', pName, district, 'beach', latitude, longitude, 'shore:' + id];
    additions.push(row);
    beaches.push(row);
  }
  return additions;
}
