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
export function unpack(region,rows,only) {
  if (!known(region) || !Array.isArray(rows) || !rows.length || rows.length>100)
    throw Error('Invalid province');
  const ids = new Set();
  const routes = [];
  for (const [id,theme,districts,stops,origin] of rows) {
    const link = theme==='link';
    if (provinceFor(id)!==region || ids.has(id) || !Object.hasOwn(themes,theme)
        || !Array.isArray(districts) || districts.length!==(link?2:1)
        || !districts.every(pair=>Array.isArray(pair) && pair.length===2 && pair.every(label))
        || !Array.isArray(stops) || stops.length!==(link?4:3) || !stops.every(stopOK)
        || !['portal','khs','both'].includes(origin)) throw Error('Invalid outing');
    ids.add(id);
    // Validate every row, but only build bilingual labels for the saved trip on resume.
    if (only !== undefined && id !== only) continue;
    const towns = districts.map(t=>t[0]), townsEn = districts.map(t=>t[1]);
    const [ko,en] = themes[theme];
    const source = origin==='both' ? '국가유산청, 공공데이터포털 / KHS, data.go.kr'
      : origin==='khs' ? '국가유산청 / Korea Heritage Service' : '공공데이터포털 / data.go.kr';
    routes.push({
      id,theme,towns,townsEn,stops,source,
      name:link ? towns.join(' → ') : towns[0]+' '+ko,
      en:link ? townsEn.join(' → ') : townsEn[0]+' '+en,
    });
  }
  return {routes};
}

// Fetch JSON on demand. Unlike a module per province, packs can be collected on exit.
const published = {gw:61,cb:39,cn:55,jb:52,jn:78,gb:68,gn:61,jj:7,gg:79};
export async function loadProvince(region,signal,only) {
  if (!known(region)) throw Error('Unknown province');
  const url = new URL('./outings/'+region+'.json',import.meta.url);
  const res = await fetch(url,{signal});
  if (!res.ok || res.status===206) throw Error('Province unavailable');
  signal?.throwIfAborted();
  const rows = await res.json();
  signal?.throwIfAborted();
  if (rows?.length < published[region]) throw Error('Incomplete outing pack');
  return unpack(region,rows,only);
}

// The dialog can close or another trip can replace the same save object
// while either this module or the province is loading.
export async function resumeOuting(ctx,pass,trip,{category,id,index},valid,signal) {
  const unchanged = () => valid() && !signal?.aborted && ctx.saved.passTrip===trip &&
    trip.category===category && trip.id===id && trip.index===index;
  if (!unchanged()) return;
  const region = provinceFor(id);
  const data = region && await loadProvince(region,signal,id);
  if (!unchanged()) return;
  const route = data?.routes[0];
  if (!route || !pass.start('outings',route,index,true)) pass.stop();
}
