import { REGIONS } from '../relay/directory.js';

const regions = ['gw','gg','cb','cn','jb','jn','gb','gn','jj'];
export const kinds = ['parking','toilet','library','info'];
async function read(url,signal) {
  if (url.protocol==='file:' && globalThis.process?.getBuiltinModule) {
    const fs = globalThis.process.getBuiltinModule('fs/promises');
    return JSON.parse(await fs.readFile(url,{encoding:'utf8',signal}));
  }
  const response = await fetch(url,{signal});
  if (!response.ok) throw new Error('Facility pack unavailable');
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
