import { checkAbort } from '../fetch.js';
export const regions = [
  ['강원', 'Gangwon', new URL('../../../data/regional-sports/gw.json', import.meta.url)],
  ['경기', 'Gyeonggi', new URL('../../../data/regional-sports/gg.json', import.meta.url)],
  ['경남', 'Gyeongnam', new URL('../../../data/regional-sports/gn.json', import.meta.url)],
  ['경북', 'Gyeongbuk', new URL('../../../data/regional-sports/gb.json', import.meta.url)],
  ['광주', 'Gwangju', new URL('../../../data/regional-sports/gj.json', import.meta.url)],
  ['대구', 'Daegu', new URL('../../../data/regional-sports/dg.json', import.meta.url)],
  ['대전', 'Daejeon', new URL('../../../data/regional-sports/dj.json', import.meta.url)],
  ['부산', 'Busan', new URL('../../../data/regional-sports/bs.json', import.meta.url)],
  ['세종시', 'Sejong', new URL('../../../data/regional-sports/sj.json', import.meta.url)],
  ['울산', 'Ulsan', new URL('../../../data/regional-sports/us.json', import.meta.url)],
  ['인천', 'Incheon', new URL('../../../data/regional-sports/ic.json', import.meta.url)],
  ['전남', 'Jeonnam', new URL('../../../data/regional-sports/jn.json', import.meta.url)],
  ['전북', 'Jeonbuk', new URL('../../../data/regional-sports/jb.json', import.meta.url)],
  ['제주', 'Jeju', new URL('../../../data/regional-sports/jj.json', import.meta.url)],
  ['충남', 'Chungnam', new URL('../../../data/regional-sports/cn.json', import.meta.url)],
  ['충북', 'Chungbuk', new URL('../../../data/regional-sports/cb.json', import.meta.url)],
];

// Position in this list is the bit number in the reviewed snapshots.
export const sports = [
  '농구', '배드민턴', '축구', '풋살', '족구', '테니스', '야구', '배구', '게이트볼',
  '파크골프', '탁구', '인라인', '운동기구',
];

export function validate(data, province) {
  if (data?.version !== 1) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Unknown sports page');
  }
  const { towns, rows } = data;
  const text = s => typeof s === 'string' && s.length && s.length <= 80 && !/[<>\p{Cc}\p{Cf}]/u.test(s);
  if (data.province !== province || !Array.isArray(towns) || !towns.length || towns.length > 48 ||
      !towns.every(text) || !Array.isArray(rows) || !rows.length || rows.length > 1400) {
    throw Error('Unexpected sports page');
  }
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 7) throw Error('Unexpected sports venue');
    const [name, town, lat, lon, mask, free, park] = row;
    if (!text(name) || !Number.isInteger(town) || !towns[town] ||
        !Number.isInteger(lat) || lat < 33e6 || lat > 39e6 ||
        !Number.isInteger(lon) || lon < 124e6 || lon > 132e6 ||
        !Number.isInteger(mask) || mask < 1 || mask >= 2 ** sports.length ||
        !Number.isInteger(free) || free < 0 || free > mask || (free & mask) !== free ||
        (park !== 0 && park !== 1) || (park && free)) throw Error('Invalid sport or fee');
  }
  return data;
}

export async function load(region, signal) {
  const [province,, file] = regions[region];
  const response = await fetch(file, { signal });
  if (!response.ok) throw Error('Missing sports page');
  const data = await response.json();
  checkAbort(signal);
  return validate(data, province);
}
