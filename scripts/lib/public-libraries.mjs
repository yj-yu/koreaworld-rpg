// Only match classified public sites to the exact archive that supplied their pin IDs.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { xz } from './korea-cells.mjs';

const root = new URL('../../public/', import.meta.url);
const read = file => JSON.parse(readFileSync(new URL(file,root)));
const provinces = {
  강원특별자치도:'강원', 경기도:'경기', 충청남도:'충남', 충청북도:'충북',
  경상북도:'경북', 경상남도:'경남', 세종특별자치시:'세종시', 제주특별자치도:'제주',
  광주광역시:'전남광주', 전라남도:'전남광주', 전남광주통합특별시:'전남광주',
  전북특별자치도:'전북', 인천광역시:'인천', 대전광역시:'대전', 울산광역시:'울산',
  대구광역시:'대구', 부산광역시:'부산',
};

export function sameDistrict(area,province,district) {
  const [region,...parts] = area.split(' ');
  return provinces[province]===region && (parts.includes(district) ||
    parts.join('')===district || (area==='세종시' && district===area));
}

export function publicSites() {
  const source = read('../data/places/portal-regions.json').groups.library;
  const pins = source.rows.map(([n,lat,lon])=>[n,Math.round(lat*1e6),Math.round(lon*1e6)]);
  const flags = read('../data/places/public-libraries.json');
  if (flags.version!==1 || flags.classification!=='공공도서관' || flags.url!==source.url ||
      flags.license!==source.license || flags.minimumDate!=='2025-01-01' ||
      createHash('sha256').update(JSON.stringify(pins)).digest('hex')!==flags.sha256) {
    throw Error('Refresh public library classification against the current portal snapshot');
  }
  const names = new Map();
  for (const [i,province,district,date,seats,books] of flags.rows) {
    if (date<flags.minimumDate) throw Error('Outdated library');
    const [name,lat,lon] = source.rows[i];
    const [x,z] = xz(lon,lat);
    if (!names.has(name)) names.set(name,[]);
    names.get(name).push({x,z,province,district,date,seats,books});
  }
  return names;
}
