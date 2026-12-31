import { read } from '../../app-ext/regional/lookup.js';

export const pages = new Map([
  ['경기', new URL('./gg.json', import.meta.url)],
  ['강원', new URL('./gw.json', import.meta.url)],
  ['충북', new URL('./cb.json', import.meta.url)],
  ['충남', new URL('./cn.json', import.meta.url)],
  ['경북', new URL('./gb.json', import.meta.url)],
  ['경남', new URL('./gn.json', import.meta.url)],
  ['전북', new URL('./jb.json', import.meta.url)],
  ['전남', new URL('./jn.json', import.meta.url)],
  ['제주', new URL('./jj.json', import.meta.url)],
  ['부산', new URL('./bs.json', import.meta.url)],
  ['대구', new URL('./dg.json', import.meta.url)],
  ['광주', new URL('./gj.json', import.meta.url)],
  ['대전', new URL('./dj.json', import.meta.url)],
  ['울산', new URL('./us.json', import.meta.url)],
  ['세종', new URL('./sj.json', import.meta.url)],
  ['인천', new URL('./ic.json', import.meta.url)],
]);

// The calendar combines Jeonnam and Gwangju. The register uses separate pages.
export function locationOf(key) {
  if (key === '세종시') return ['세종', key];
  const parts = key.split(' ');
  if (parts.length !== 2) throw Error('Invalid district');
  const [province, district] = parts;
  const region = province === '전남광주' ? (district.endsWith('구') ? '광주' : '전남') : province;
  if (!pages.has(region) || !/^[가-힣]{1,8}[시군구]$/.test(district)) throw Error('Invalid region');
  return [region, district];
}

// Sheet numbers and column order match the 2026 MCST workbook.
const limits = [
  [1,1,1,1], [10000,10000,10000,100,100], [1,1,1,1], [1,1,1,1], [100,100],
];

export function forDistrict(page, region, district) {
  if (page?.v !== 1 || page.date !== '2026-01-01' || page.region !== region ||
      !Array.isArray(page.rows) || !page.rows.length || page.rows.length > 80) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Unexpected cultural register');
  }
  const names = new Set(), ids = new Set(), result = [];
  for (const row of page.rows) {
    if (!Array.isArray(row)) throw Error('Invalid facility');
    const [area,name,sheet,line] = row;
    const max = limits[sheet - 5];
    if (typeof area !== 'string' || !/^[가-힣]{1,8}[시군구]$/.test(area) ||
        typeof name !== 'string' || !name.trim() || name.length > 50 || /[<>\p{Cc}\p{Cf}]/u.test(name) ||
        names.has(name) || !Number.isInteger(sheet) || !max ||
        !Number.isInteger(line) || line < 6 || line > 400 || ids.has(sheet * 1000 + line) ||
        row.length !== max.length + 4) throw Error('Invalid cultural register row');
    let present = false;
    for (let i = 0; i < max.length; i++) {
      const n = row[i + 4];
      if (!Number.isInteger(n) || n < 0 || n > max[i]) throw Error('Invalid facility measure');
      if (n > 0) present = true;
    }
    if (!present) throw Error('Empty facility measures');
    names.add(name);
    ids.add(sheet * 1000 + line);
    if (area === district) result.push(row);
  }
  if (!result.length || result.length > 12) throw Error('Review district coverage');
  return result;
}

export async function spaces(key, signal) {
  const [region, district] = locationOf(key);
  return forDistrict(await read(pages.get(region), signal, 5120), region, district);
}
