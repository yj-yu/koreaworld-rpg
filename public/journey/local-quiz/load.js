export const provinces = [
  ['gw','강원','Gangwon'], ['cb','충북','Chungbuk'], ['cn','충남','Chungnam'],
  ['jb','전북','Jeonbuk'], ['jn','전남','Jeonnam'], ['gb','경북','Gyeongbuk'],
  ['gn','경남','Gyeongnam'], ['jj','제주','Jeju'], ['gg','경기','Gyeonggi'],
].map(([id,ko,en])=>({id,ko,en}));

const categories = new Map([
  ['15017323','museum'], ['15013109','library'], ['15012894','market'],
  ['15012890','park'], ['15013111','forest'], ['15021141','attraction'],
  ['15013194','tree'], ['khs','heritage'],
]);

export async function load(id,{extra=false,signal}={}) {
  const region = provinces.find(p=>p.id===id);
  if (!region) throw Error('Unknown region');
  const url = new URL((extra?'./extra/':'./packs/')+id+'.json',import.meta.url);
  const res = await fetch(url,{signal});
  signal?.throwIfAborted();
  if (!res.ok) throw Error('Offline');
  const rows = await res.json();
  signal?.throwIfAborted();
  if (!Array.isArray(rows) || !rows.length || rows.length>150) throw Error('Invalid pack');
  for (const row of rows) {
    if (!Array.isArray(row) || row.length!==8 || !row.every(v=>typeof v==='string' && v.trim())
      || !row[0].startsWith(region.ko+' ') || categories.get(row[6])!==row[1])
      throw Error('Invalid entry');
  }
  return rows;
}
