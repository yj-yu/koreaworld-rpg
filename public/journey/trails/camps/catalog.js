import { checkAbort } from '../fetch.js';
// The two releases overlap in fourteen regions outside Seoul.
export const regions = [
  ['강원', 'Gangwon', new URL('../../../data/camp-fields/gw.json', import.meta.url)],
  ['경기', 'Gyeonggi', new URL('../../../data/camp-fields/gg.json', import.meta.url)],
  ['경남', 'Gyeongnam', new URL('../../../data/camp-fields/gn.json', import.meta.url)],
  ['경북', 'Gyeongbuk', new URL('../../../data/camp-fields/gb.json', import.meta.url)],
  ['대구', 'Daegu', new URL('../../../data/camp-fields/dg.json', import.meta.url)],
  ['대전', 'Daejeon', new URL('../../../data/camp-fields/dj.json', import.meta.url)],
  ['부산', 'Busan', new URL('../../../data/camp-fields/bs.json', import.meta.url)],
  ['울산', 'Ulsan', new URL('../../../data/camp-fields/us.json', import.meta.url)],
  ['인천', 'Incheon', new URL('../../../data/camp-fields/ic.json', import.meta.url)],
  ['전남광주', 'Jeonnam Gwangju', new URL('../../../data/camp-fields/jn.json', import.meta.url)],
  ['전북', 'Jeonbuk', new URL('../../../data/camp-fields/jb.json', import.meta.url)],
  ['제주', 'Jeju', new URL('../../../data/camp-fields/jj.json', import.meta.url)],
  ['충남', 'Chungnam', new URL('../../../data/camp-fields/cn.json', import.meta.url)],
  ['충북', 'Chungbuk', new URL('../../../data/camp-fields/cb.json', import.meta.url)],
];

function between(n, low, high) {
  return Number.isInteger(n) && low <= n && n <= high;
}

export function validate(page, region) {
  if (page?.v !== 1) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Unknown camp page');
  }
  const { towns, rows } = page;
  if (page.region !== region || !Array.isArray(towns) || !between(towns.length, 1, 50) ||
      !towns.every(n => typeof n === 'string' && n.length && n.length <= 20) ||
      !Array.isArray(rows) || !between(rows.length, 1, 300)) throw Error('Invalid camp region');
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 7) throw Error('Invalid camp record');
    const [name, town, lat, lon, seasons, types, extras] = row;
    if (typeof name !== 'string' || !between(name.length, 1, 64) || !between(town, 0, towns.length - 1) ||
        !between(lat, 33e6, 39e6) || !between(lon, 124e6, 132e6) || !between(seasons, 1, 15) ||
        !between(types, 1, 15) || !between(extras, 0, 31)) throw Error('Invalid camp fields');
  }
  return page;
}

export async function load([region, , url], signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error('Camp page unavailable');
  const data = await response.json();
  checkAbort(signal);
  return validate(data, region);
}
