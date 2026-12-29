// The source contains endpoints and surveyed lengths, not route geometry.
import { readFileSync } from 'node:fs';
import { O } from '../lib/korea-cells.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { loadAreas } from '../regional-services/areas.mjs';

const regions = new Map([
  ['강원특별자치도', '강원'], ['경기도', '경기'], ['경상남도', '경남'], ['경상북도', '경북'],
  ['대구광역시', '대구'], ['대전광역시', '대전'], ['부산광역시', '부산'], ['울산광역시', '울산'],
  ['인천광역시', '인천'], ['전남광주통합특별시', '전남광주'], ['전라남도', '전남광주'],
  ['전북특별자치도', '전북'], ['충청남도', '충남'], ['충청북도', '충북']
]);

function endpoint(lat, lon) {
  const x = Math.round((lon / 1e6 - O.lon) * O.kx);
  const z = Math.round((O.lat - lat / 1e6) * O.kz);
  return { x, z };
}

export function select(rows, geo, sample) {
  const unique = new Map();
  for (const [province, district, name, a, b, c, d, metres, kind, day] of rows) {
    const from = endpoint(a, b), to = endpoint(c, d);
    const chord = Math.hypot(from.x - to.x, from.z - to.z);
    if (chord < 250 || chord > metres * 1.1 || metres > chord * 4) continue;
    const id = geo.at(from.x, from.z);
    if (!id || geo.at(to.x, to.z) !== id) continue;
    const area = geo.names[id];
    const [region, ...local] = area.split(' ');
    if (regions.get(province) !== region ||
        ![local[0], local.join('')].includes(district.replaceAll(' ', ''))) continue;
    if ([from, to].some(p => sample(p.x, p.z).some(value => value === 13 || value === 255))) continue;
    const key = [from, to].map(p => p.x + ',' + p.z).sort().join('/');
    const earlier = unique.get(key);
    if (earlier && earlier.day >= day) continue;
    unique.set(key, { area, name, from, to, metres, kind, day });
  }
  return [...unique.values()];
}

export function records() {
  const path = new URL('../../data/amenities/cycle-endpoints.json', import.meta.url);
  const data = JSON.parse(readFileSync(path));
  if (data.source !== 15100063 || data.version !== 1 || data.license !== '이용허락범위 제한 없음') {
    throw Error('Review route source');
  }
  return select(data.rows, loadAreas(), groundAt);
}
