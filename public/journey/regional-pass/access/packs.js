import { REGIONS } from '../relay/directory.js';

const regions = ['gw','gg','cb','cn','jb','jn','gb','gn','jj'];
export const kinds = ['parking','toilet','library','info'];
async function read(url,signal) {
  if (url.protocol==='file:' && globalThis.process?.getBuiltinModule) {
    const fs = globalThis.process.getBuiltinModule('fs/promises');
    return JSON.parse(await fs.readFile(url,{encoding:'utf8',signal}));
  }
  const response = await fetch(url,{signal});
  if (!response.ok || response.status===206) throw new Error('Facility pack unavailable');
  return response.json();
}

// Across the supported 33 to 39° latitude band a 2 km arc is always
// inside these conservative bounds. Use only as a rejection test;
// ranking.js still decides inclusion and order by great-circle distance.
function inReach(row, stops) {
  for (const stop of stops) {
    if (Math.abs(row[3] - stop[2]) <= 0.019 && Math.abs(row[4] - stop[3]) <= 0.024) return true;
  }
  return false;
}

export function routeRows(route,signal) {
  const region = REGIONS.find(r=>r.districts.some(area=>area.id===route.district));
  return districtRows(region,route.district,{signal,stops:route.stops});
}

// Fetch just the active delivery district. No index request or retained cache.
export async function districtRows(region,district,{signal,load=read,stops}={}) {
  if (!regions.includes(region?.id) || typeof district!=='string' ||
      !/^(?:q[0-9]+|jj-jeju|jj-seogwipo)$/.test(district) || !region.districts.some(d=>d.id===district)) {
    throw new Error('Unknown district');
  }
  signal?.throwIfAborted();
  const data = await load(new URL('./packs/' + district + '.json',import.meta.url),signal);
  signal?.throwIfAborted();
  return filterRows(data,district,stops);
}

function filterRows(data,district,stops) {
  if (data?.version!==1 || !Array.isArray(data.rows)) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw new Error('Unrecognized facility pack');
  }
  // Published packs already contain a single district. Reuse the
  // decoded array unless a stop filter or invalid record requires a subset.
  let filtered;
  const rows = data.rows;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (Array.isArray(row) && row[0] === district && kinds.includes(row[1]) &&
        typeof row[2] === 'string' && row[2].trim() &&
        Number.isFinite(row[3]) && Number.isFinite(row[4]) &&
        row[3]>33 && row[3]<39 && row[4]>124 && row[4]<132 && (!stops || inReach(row, stops))) {
      filtered?.push(row);
    } else {
      filtered ??= rows.slice(0,i);
    }
  }
  return filtered ?? rows;
}

// Mail uses the districts already checked by the province loader.
// Only request facilities when opening the stop selector.
export async function journeyRows(route, signal, load = read) {
  if (route.round && route.secondDistrict && route.secondDistrict!==route.district) {
    const region = REGIONS.find(r=>r.districts.some(d=>d.id===route.district));
    const leg = (id,i)=>districtRows(region,id,{signal,load,stops:route.stops.slice(i,i+3)});
    const [a,b] = await Promise.all([leg(route.district,0),leg(route.secondDistrict,3)]);
    signal?.throwIfAborted();
    return [a,a,a,b,b,b,a];
  }
  if (route.district) {
    const rows = await routeRows(route, signal);
    return route.stops.map(() => rows);
  }
  signal?.throwIfAborted();
  const index = await load(new URL('./journeys/index.json', import.meta.url), signal);
  signal?.throwIfAborted();
  // Expedition stops reuse districts from the source journeys and peak records.
  const ids = route.summitDistricts ?? index?.routes?.[route.id];
  if (index?.version !== 1 || !index.parts || !Array.isArray(ids) ||
      ids.length !== route.stops.length) throw Error('Unknown journey facilities');
  const pending = new Map(), areas = new Map();
  for (const id of ids) {
    if (id === null || areas.has(id)) continue;
    const region = REGIONS.find(r => r.districts.some(d => d.id === id));
    if (!region) throw Error('Unknown journey district');
    const part = index.parts[id];
    if (part !== undefined && (!Number.isInteger(part) || part < 0 || part >= 256))
      throw Error('Unknown facility supplement');
    areas.set(id, {region, part, stops: route.stops.filter((_, i) => ids[i] === id)});
  }
  const results = new Map();
  await Promise.all([...areas].map(async ([id, {region, part, stops}]) => {
    if (part !== undefined && !pending.has(part)) {
      const url = new URL('./journeys/' + part + '.json', import.meta.url);
      // Older indexes had no keys. Never reuse unversioned supplements with a keyed index.
      if (index.keys !== undefined) {
        const key = typeof index.keys === 'string' && index.keys.slice(part * 6, part * 6 + 6);
        if (!key || !/^[\w-]{6}$/.test(key)) throw Error('Unknown facility supplement key');
        url.search = key;
      }
      pending.set(part, load(url, signal));
    }
    const [base, extra] = await Promise.all([
      districtRows(region, id, {load, signal, stops}), pending.get(part)
    ]);
    signal?.throwIfAborted();
    results.set(id, part === undefined ? base : base.concat(filterRows(extra, id, stops)));
  }));
  return ids.map(id => results.get(id) ?? []);
}
