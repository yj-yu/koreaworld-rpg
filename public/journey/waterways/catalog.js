// Historical KRC district labels. Do not substitute a current address or
// infer access from the register. One province is requested at a time.
export const regions = [
  ['jn','전라남도','Jeonnam',1003], ['gb','경상북도','Gyeongbuk',670],
  ['gn','경상남도','Gyeongnam',569], ['jb','전라북도','Jeonbuk',404],
  ['cn','충청남도','Chungnam',228], ['cb','충청북도','Chungbuk',187],
  ['gg','경기도','Gyeonggi',92], ['us','울산광역시','Ulsan',85],
  ['gw','강원도','Gangwon',79], ['gj','광주광역시','Gwangju',48],
  ['dg','대구광역시','Daegu',22], ['ic','인천광역시','Incheon',18],
  ['jj','제주특별자치도','Jeju',10], ['bs','부산광역시','Busan',5],
  ['dj','대전광역시','Daejeon',3], ['sj','세종특별자치시','Sejong',1],
];

export function pageUrl(key) {
  if (!regions.some(([id]) => key === id)) throw Error('Unknown region');
  return new URL('../../data/irrigation/'+key+'.json',import.meta.url);
}

export function records(data,key) {
  const region = regions.find(([id]) => id === key);
  if (data?.version !== 1) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Water register version');
  }
  if (!region || data.region !== key || !Array.isArray(data.districts) || data.districts.length > 32)
    throw Error('Mismatched province');
  const names = new Set();
  let total = 0;
  for (const pair of data.districts) {
    if (!Array.isArray(pair) || pair.length !== 2) throw Error('District row');
    const [area,rows] = pair;
    if (typeof area !== 'string' || !/^[가-힣]{2,9}( [가-힣]{2,9})?$/.test(area) ||
        names.has(area) || !Array.isArray(rows) || !rows.length || rows.length > 200)
      throw Error('District name or size');
    names.add(area);
    for (const row of rows) {
      if (!Array.isArray(row) || row.length !== 5 || typeof row[0] !== 'string' ||
          !/^[가-힣0-9() -]{1,24}$/.test(row[0]) || (row[1] !== 'M' && row[1] !== 'S'))
        throw Error('Facility row');
      for (let i=2; i<5; i++) {
        if (!Number.isSafeInteger(row[i]) || row[i] < (i === 4 ? 1 : 0) || row[i] > 100000000)
          throw Error('Invalid measure');
      }
      total++;
    }
  }
  if (region[3] !== total) throw Error('Incomplete register');
  return data.districts;
}

// Raw values are integer hundredths. Preserve a recorded zero.
export function measurements([,,basin,benefit,capacity]) {
  return { basin:basin/100, benefit:benefit/100, capacity:capacity*10 };
}
