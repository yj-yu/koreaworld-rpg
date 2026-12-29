// A user selects one province. Keep all URL literals visible to the versioning pass.
export const libraryAreas = [
  ['강원','Gangwon',new URL('../data/library-local/gw.json',import.meta.url)],
  ['경기','Gyeonggi',new URL('../data/library-local/gg.json',import.meta.url)],
  ['경남','Gyeongnam',new URL('../data/library-local/gn.json',import.meta.url)],
  ['경북','Gyeongbuk',new URL('../data/library-local/gb.json',import.meta.url)],
  ['대구','Daegu',new URL('../data/library-local/dg.json',import.meta.url)],
  ['대전','Daejeon',new URL('../data/library-local/dj.json',import.meta.url)],
  ['부산','Busan',new URL('../data/library-local/bs.json',import.meta.url)],
  ['세종시','Sejong',new URL('../data/library-local/sj.json',import.meta.url)],
  ['울산','Ulsan',new URL('../data/library-local/us.json',import.meta.url)],
  ['인천','Incheon',new URL('../data/library-local/ic.json',import.meta.url)],
  ['전남광주','Jeonnam / Gwangju',new URL('../data/library-local/jn.json',import.meta.url)],
  ['전북','Jeonbuk',new URL('../data/library-local/jb.json',import.meta.url)],
  ['제주','Jeju',new URL('../data/library-local/jj.json',import.meta.url)],
  ['충남','Chungnam',new URL('../data/library-local/cn.json',import.meta.url)],
  ['충북','Chungbuk',new URL('../data/library-local/cb.json',import.meta.url)],
];

export function initialArea({position,cities},cityAt) {
  function region(city) {
    const key = city?.id.split(' ')[0];
    if (key==='전남' || key==='광주') return '전남광주';
    if (key==='세종') return '세종시';
    return libraryAreas.some(([label])=>label===key) ? key : null;
  }
  const current = region(cityAt?.(position.x,position.z));
  if (current) return current;
  let selected = '경기', best = Infinity;
  for (const city of cities || []) {
    const key = region(city);
    if (!key) continue;
    for (const {x,z} of city.regions) {
      const distance = (position.x-x)**2 + (position.z-z)**2;
      if (distance<best) {
        best = distance;
        selected = key;
      }
    }
  }
  return selected;
}

// Check decompressed bytes before JSON parsing, including chunked responses.
export async function libraryFile(url,{signal}) {
  const response = await fetch(url,{signal});
  const max = 32768;
  if (!response.ok || !response.body || Number(response.headers.get('content-length'))>max) {
    await response.body?.cancel();
    throw Error('Unexpected library response');
  }
  const reader = response.body.getReader();
  const bytes = new Uint8Array(max);
  let used = 0;
  try {
    for (;;) {
      const {done,value} = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      if (value.byteLength>max-used) throw Error('Oversized library response');
      bytes.set(value,used);
      used += value.byteLength;
    }
  } catch (error) {
    reader.cancel().catch(()=>{});
    throw error;
  }
  return {ok:true,json:()=>JSON.parse(new TextDecoder().decode(bytes.subarray(0,used)))};
}
