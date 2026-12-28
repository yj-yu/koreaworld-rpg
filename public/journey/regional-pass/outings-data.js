export const provinces = [
  ['gw','강원','Gangwon'],
  ['cb','충북','Chungbuk'],
  ['cn','충남','Chungnam'],
  ['jb','전북','Jeonbuk'],
  ['jn','전남','Jeonnam'],
  ['gb','경북','Gyeongbuk'],
  ['gn','경남','Gyeongnam'],
  ['jj','제주','Jeju'],
  ['gg','경기','Gyeonggi'],
].map(([id,ko,en])=>({id,ko,en}));

const themes = {
  history:['역사 유적','Historic places'],
  culture:['문화 산책','Culture walk'],
  market:['장터 나들이','Market outing'],
  green:['초록 산책','Green spaces'],
  local:['동네 탐방','Local sights'],
  link:['이웃 여행','Across districts'],
};

const known = id => provinces.some(p=>p.id===id);
const label = s => typeof s==='string' && s.trim().length>0 && s.length<=160;

export function provinceFor(id) {
  if (typeof id !== 'string' || !/^[a-z]{2}-[a-z0-9-]{3,56}$/.test(id)) return null;
  return known(id.slice(0,2)) ? id.slice(0,2) : null;
}

function stopOK(s) {
  return Array.isArray(s) && s.length===4 && label(s[0]) && label(s[1])
    && Number.isFinite(s[2]) && s[2]>32 && s[2]<39
    && Number.isFinite(s[3]) && s[3]>124 && s[3]<132;
}

// Each row names its own districts. A stale or broken pack must not move a saved target.
export function unpack(region,rows) {
  if (!known(region) || !Array.isArray(rows) || !rows.length || rows.length>100)
    throw Error('Invalid province');
  const ids = new Set();
  const routes = rows.map(([id,theme,districts,stops,origin])=>{
    const link = theme==='link';
    if (provinceFor(id)!==region || ids.has(id) || !Object.hasOwn(themes,theme)
        || !Array.isArray(districts) || districts.length!==(link?2:1)
        || !districts.every(pair=>Array.isArray(pair) && pair.length===2 && pair.every(label))
        || !Array.isArray(stops) || stops.length!==(link?4:3) || !stops.every(stopOK)
        || !['portal','khs','both'].includes(origin)) throw Error('Invalid outing');
    ids.add(id);
    const towns = districts.map(t=>t[0]), townsEn = districts.map(t=>t[1]);
    const [ko,en] = themes[theme];
    const source = origin==='both' ? '국가유산청, 공공데이터포털 / KHS, data.go.kr'
      : origin==='khs' ? '국가유산청 / Korea Heritage Service' : '공공데이터포털 / data.go.kr';
    return {
      id,theme,towns,townsEn,stops,source,
      name:link ? towns.join(' → ') : towns[0]+' '+ko,
      en:link ? townsEn.join(' → ') : townsEn[0]+' '+en,
    };
  });
  return {routes};
}

// Fetch JSON on demand. Unlike a module per province, packs can be collected on exit.
export async function loadProvince(region,signal) {
  if (!known(region)) throw Error('Unknown province');
  const url = new URL('./outings/'+region+'.json',import.meta.url);
  const res = await fetch(url,{signal});
  if (!res.ok) throw Error('Province unavailable');
  signal?.throwIfAborted();
  const rows = await res.json();
  signal?.throwIfAborted();
  return unpack(region,rows);
}
