import { REGIONS } from './directory.js';

// Use literal module-relative URLs so the game's versioner can see every
// pack. Nothing is fetched until a district or saved route is selected.
const urls = {
  gw: new URL('./packs/gw.json', import.meta.url),
  gg: new URL('./packs/gg.json', import.meta.url),
  cb: new URL('./packs/cb.json', import.meta.url),
  cn: new URL('./packs/cn.json', import.meta.url),
  jb: new URL('./packs/jb.json', import.meta.url),
  jn: new URL('./packs/jn.json', import.meta.url),
  gb: new URL('./packs/gb.json', import.meta.url),
  gn: new URL('./packs/gn.json', import.meta.url),
  jj: new URL('./packs/jj.json', import.meta.url),
};

export async function readPack(url,signal) {
  if (url.protocol==='file:' && globalThis.process?.getBuiltinModule) {
    const fs = globalThis.process.getBuiltinModule('fs/promises');
    return JSON.parse(await fs.readFile(url,{encoding:'utf8',signal}));
  }
  const response = await fetch(url,{signal});
  if (!response.ok || response.status===206) throw new Error('Delivery map unavailable: '+response.status);
  signal?.throwIfAborted();
  return response.json();
}

function stopValid(row) {
  if (!Array.isArray(row) || row.length<4) return false;
  const [ko,en,lat,lon] = row;
  return typeof ko==='string' && !!ko && typeof en==='string' && !!en &&
    Number.isFinite(lat) && lat>=33 && lat<=39 &&
    Number.isFinite(lon) && lon>=124 && lon<=132;
}

export function validate(region,routes) {
  if (!Array.isArray(routes) || !routes.length || routes.length!==region.count) return false;
  const expected = new Map(region.districts.map(d=>[d.id,d.count]));
  const ids = new Set();
  for (const r of routes) {
    if (typeof r?.id!=='string' || !r.id.startsWith('rel-'+r.district+'-') ||
        !expected.get(r.district) || ids.has(r.id) ||
        typeof r.name!=='string' || !r.name || typeof r.en!=='string' || !r.en ||
        !Array.isArray(r.stops) || r.stops.length!==3 || !r.stops.every(stopValid)) return false;
    expected.set(r.district,expected.get(r.district)-1);
    ids.add(r.id);
  }
  return [...expected.values()].every(count=>count===0);
}

export async function loadRegion(region,{signal,read=readPack}={}) {
  if (!Object.hasOwn(urls,region?.id)) throw new Error('Unknown delivery region');
  signal?.throwIfAborted();
  const routes = await read(urls[region.id],signal);
  signal?.throwIfAborted();
  if (!validate(region,routes)) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw new Error('Delivery directory is out of date');
  }
  return routes;
}

// A save cannot provide a URL, coordinate, stop name or arbitrary file path.
// Restoring a route keeps just that one itinerary after the lookup.
export async function savedRoute(id,options) {
  if (typeof id!=='string' || !id.startsWith('rel-')) return;
  const district = id.slice(4,id.lastIndexOf('-'));
  const region = REGIONS.find(r=>r.districts.some(d=>d.id===district));
  if (!region) return;
  const rows = await loadRegion(region,options);
  if (/-[a-f0-9]{24}$/.test(id)) {
    const {rounds} = await import('./rounds.js');
    options?.signal?.throwIfAborted();
    return rounds(region,rows,null,id)[0];
  }
  return rows.find(r=>r.id===id);
}
