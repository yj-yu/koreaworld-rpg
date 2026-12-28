const regions = new Set(['gw','gg','cb','cn','jb','jn','gb','gn','jj']);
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

// Fetch just the active delivery district. No index request or retained cache.
export async function districtRows(region,district,{signal,load=read}={}) {
  if (!regions.has(region?.id) || typeof district!=='string' ||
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
  const rows = [];
  for (const row of data.rows) {
    if (!Array.isArray(row) || row[0]!==district) continue;
    const [,kind,name,lat,lon] = row;
    if (kinds.includes(kind) && typeof name==='string' && name.trim() &&
        Number.isFinite(lat) && Number.isFinite(lon) && lat>33 && lat<39 && lon>124 && lon<132) rows.push(row);
  }
  return rows;
}
