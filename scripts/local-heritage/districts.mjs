// Assign the district offline. Neither addresses nor coordinates are
// written out. This register includes private and intangible heritage.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { xz } from '../lib/korea-cells.mjs';
import { loadAreas } from '../regional-services/areas.mjs';

const province = {
  부산광역시:'부산', 대구광역시:'대구', 인천광역시:'인천', 대전광역시:'대전',
  광주광역시:'전남광주', 울산광역시:'울산', 세종특별자치시:'세종시', 경기도:'경기',
  충청북도:'충북', 충청남도:'충남', 경상북도:'경북', 경상남도:'경남',
  전라북도:'전북', 전북특별자치도:'전북', 전라남도:'전남광주', 전남광주통합특별시:'전남광주',
  강원도:'강원', 강원특별자치도:'강원', 제주특별자치도:'제주',
};

export function agrees(area, [region,city,ward]) {
  const [district,first,second] = area.split(' ');
  if (!Object.hasOwn(province,region) || province[region] !== district) return false;
  if (district === '세종시') return true;
  if (!first || city !== first) return false;
  if (region === '광주광역시' && !first.endsWith('구')) return false;
  if (region === '전라남도' && first.endsWith('구')) return false;
  return !second || ward === second;
}

export function districts(inputs,geo) {
  const groups = new Map();
  for (const [lat,lon,addresses,name,kind,era,date,reference] of inputs) {
    const id = geo.at(...xz(lon,lat));
    const area = geo.names[id];
    if (!id || !area || !addresses.length || !addresses.every(addr => agrees(area,addr))) continue;
    if (!groups.has(area)) groups.set(area,new Map());
    const entries = groups.get(area);
    const key = name.replace(/\s/g,'');
    const previous = entries.get(key);
    const row = [name,kind,era,date,reference];
    // Suppress ambiguous ties at the newest date regardless of input order.
    if (!previous || previous.reference < reference) entries.set(key,{row,reference});
    else if (reference === previous.reference && JSON.stringify(previous.row) !== JSON.stringify(row)) {
      previous.row = null;
    }
  }
  const result = {};
  for (const area of [...groups.keys()].sort()) {
    const rows = [...groups.get(area).values()].map(v=>v.row).filter(Boolean);
    if (rows.length) result[area] = rows.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
  }
  return result;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const rows = JSON.parse(readFileSync(0,'utf8'));
  process.stdout.write(JSON.stringify(districts(rows,loadAreas())));
}
