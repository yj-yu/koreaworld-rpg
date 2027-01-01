// Loaded on demand from the relay facility sheet. Keep only the selected
// stop lists for this visit, never the province response or a global cache.
import { REGIONS } from '../relay/directory.js';
import { cosLat, haversine, threshold, RADIUS } from './ranking.js';

const files = {
  gw:new URL('./culture/gw.json',import.meta.url),
  gg:new URL('./culture/gg.json',import.meta.url),
  cb:new URL('./culture/cb.json',import.meta.url),
  cn:new URL('./culture/cn.json',import.meta.url),
  jb:new URL('./culture/jb.json',import.meta.url),
  jn:new URL('./culture/jn.json',import.meta.url),
  gb:new URL('./culture/gb.json',import.meta.url),
  gn:new URL('./culture/gn.json',import.meta.url),
  jj:new URL('./culture/jj.json',import.meta.url)
};
const types = ['museum','traditional','heritage'];
const radius = threshold(RADIUS);

function incompatible() {
  globalThis.dispatchEvent?.(new Event('koop:skew'));
  throw Error('Unexpected relay culture data');
}

function groupsAt(stop,ids,rows,district) {
  if (!Array.isArray(ids) || ids.length>6) return incompatible();
  const [, , lat,lon] = stop;
  const cos = cosLat(lat), groups = [];
  let previous = -1;
  for (const id of ids) {
    if (!Number.isInteger(id) || id<0 || id>=rows.length || ids.indexOf(id)!==ids.lastIndexOf(id)) {
      return incompatible();
    }
    const row = rows[id];
    if (!Array.isArray(row) || row.length!==5 || row[0]!==district) return incompatible();
    const [,kind,name,y,x] = row;
    const type = types.indexOf(kind);
    if (type<0 || typeof name!=='string' || !name.trim() || name.length>72 ||
        /[<>\p{Cc}\p{Cf}]/u.test(name) || !Number.isFinite(y) || !Number.isFinite(x) ||
        y<=33 || y>=39 || x<=124 || x>=132) return incompatible();
    const score = haversine(lat,lon,cos,y,x);
    if (!Number.isFinite(score) || score>radius || score<previous) return incompatible();
    const group = groups[type] ??= [];
    if (group.length===2) return incompatible();
    group.push({row,score});
    previous = score;
  }
  return groups;
}

export function cultureStops(pack,region,route) {
  if (pack?.version!==1 || pack.region!==region || !Array.isArray(pack.rows) ||
      pack.rows.length>200 || !pack.links || typeof pack.links!=='object' || Array.isArray(pack.links)) {
    return incompatible();
  }
  function leg(id,offset,district = route.district) {
    if (!Object.hasOwn(pack.links,id)) return [];
    const stops = pack.links[id];
    if (!Array.isArray(stops) || stops.length!==3) return incompatible();
    return stops.map((ids,i)=>groupsAt(route.stops[offset+i],ids,pack.rows,district));
  }
  if (!route.round) return leg(route.id,0);

  // Each half uses an existing three-stop index in this same province.
  // Keep empty positions when only one half has sites. The final depot
  // is the original pickup, so it shares that list without another lookup.
  const first = leg(route.id.slice(0,-12),0);
  const other = route.secondDistrict ?? route.district;
  const second = leg('rel-'+other+'-'+route.id.slice(-12),3,other);
  if (!first.length && !second.length) return [];
  const start = first[0] ?? [];
  return [start,first[1] ?? [],first[2] ?? [],second[0] ?? [],second[1] ?? [],second[2] ?? [],start];
}

// Content-Length may be absent or describe compressed bytes. Check the
// decoded stream before appending each chunk or parsing any JSON.
async function readPack(response,signal) {
  if (!response.ok || !response.body) throw Error('Culture pack unavailable');
  const reader = response.body.getReader();
  const bytes = new Uint8Array(16384);
  let used = 0;
  try {
    for (;;) {
      const {done,value} = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      if (value.byteLength>bytes.length-used) {
        reader.cancel().catch(()=>{});
        return incompatible();
      }
      bytes.set(value,used);
      used += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,used)));
}

export async function findCulture(route,signal,t,request=fetch) {
  signal.throwIfAborted();
  const region = REGIONS.find(r=>r.districts.some(d=>d.id===route.district));
  const prefix = 'rel-'+route.district+'-';
  if (!region || typeof route.id!=='string' || !route.id.startsWith(prefix) ||
      route.stops?.length!==(route.round ? 7 : 3) ||
      (route.round && !/^[a-f0-9]{24}$/.test(route.id.slice(prefix.length)))) {
    throw Error('Invalid delivery route');
  }
  const response = await request(files[region.id],{signal});
  signal.throwIfAborted();
  const groups = cultureStops(await readPack(response,signal),region.id,route);
  return {
    groups, kinds:types,
    labels:{
      museum:t('박물관과 미술관','Museums and galleries'),
      traditional:t('전통시장','Traditional markets'),
      heritage:t('국가유산','Cultural heritage')
    },
    dates:{ museum:'2019-09-17 ~ 2026-11-25', traditional:'2026-11-09', heritage:'2026-12-26' }
  };
}
