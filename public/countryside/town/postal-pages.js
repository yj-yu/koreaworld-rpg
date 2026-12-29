export const regions = [
  ['강원',new URL('../../data/parcel-codes/gw.json',import.meta.url)],
  ['경기',new URL('../../data/parcel-codes/gg.json',import.meta.url)],
  ['경남',new URL('../../data/parcel-codes/gn.json',import.meta.url)],
  ['경북',new URL('../../data/parcel-codes/gb.json',import.meta.url)],
  ['대구',new URL('../../data/parcel-codes/dg.json',import.meta.url)],
  ['부산',new URL('../../data/parcel-codes/bs.json',import.meta.url)],
  ['울산',new URL('../../data/parcel-codes/us.json',import.meta.url)],
  ['인천',new URL('../../data/parcel-codes/ic.json',import.meta.url)],
  ['전남',new URL('../../data/parcel-codes/jn.json',import.meta.url)],
  ['전북',new URL('../../data/parcel-codes/jb.json',import.meta.url)],
  ['제주',new URL('../../data/parcel-codes/jj.json',import.meta.url)],
  ['충남',new URL('../../data/parcel-codes/cn.json',import.meta.url)],
  ['충북',new URL('../../data/parcel-codes/cb.json',import.meta.url)],
];

const pair = row => Array.isArray(row) && row.length === 2;
const hasName = name => typeof name === 'string' && name.length > 0 && name.length <= 40;

export function postalGroups(data,province) {
  if (data?.version !== 1) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Unknown sorting puzzle edition');
  }
  if (province !== data.province || !Array.isArray(data.groups) || !data.groups.length) {
    throw Error('Invalid province');
  }
  const seen = new Set();
  for (const group of data.groups) {
    if (!pair(group) || !hasName(group[0]) || seen.has(group[0]) || !Array.isArray(group[1])) {
      throw Error('Invalid district');
    }
    seen.add(group[0]);
    const codes = new Set();
    for (const entry of group[1]) {
      if (!pair(entry) || !hasName(entry[0]) || typeof entry[1] !== 'string' || !/^[0-9]{5}$/.test(entry[1])) {
        throw Error('Invalid office record');
      }
      codes.add(entry[1]);
    }
    if (codes.size < 2) throw Error('Too few distinct codes');
  }
  return data.groups;
}
