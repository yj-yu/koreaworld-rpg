import { metres } from '../regional-relay/districts.mjs';

// The MOIS registry distinguishes open facilities inside establishments
// from standalone public restrooms. Keep the designation visible even in
// the compact row schema, and never infer access from a business name.
export function designatedName(name) {
  return name.replace(/\s+/gu, '').includes('개방화장실') ? name : name + ' (개방화장실)';
}

function key(name) {
  return name.normalize('NFKC').replace(/\s|공중화장실|개방화장실|화장실|[()]/gu, '').toLowerCase();
}

export function includeDesignated(toilets, snapshot, lookup) {
  if (snapshot.url !== toilets.url || snapshot.license !== toilets.license ||
      snapshot.type !== '개방화장실' || snapshot.title !== toilets.title ||
      JSON.stringify(snapshot.window) !== JSON.stringify(toilets.dates) ||
      snapshot.fields.join() !== 'district,name,lat,lon,date') throw Error('Unexpected open restroom source');
  const grid = new Map();
  const cell = n => Math.floor(n * 500);
  function index(name, lat, lon) {
    const id = cell(lat) * 100000 + cell(lon);
    if (!grid.has(id)) grid.set(id, []);
    grid.get(id).push({ key: key(name), lat, lon });
  }
  for (const row of toilets.rows) index(...row);
  function duplicate(point) {
    const id = cell(point.lat) * 100000 + cell(point.lon);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const existing = grid.get(id + dy * 100000 + dx);
      if (existing?.some(p => metres(p, point) < (p.key === point.key ? 100 : 30))) return true;
    }
    return false;
  }
  const rows = [...toilets.rows];
  for (const [region, records] of Object.entries(snapshot.groups)) {
    for (const row of records) {
      if (!Array.isArray(row) || row.length !== 5) throw Error('Unexpected open restroom columns');
      const [district, name, lat, lon, issued] = row;
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || !/^\d{4}-\d\d-\d\d$/.test(issued) ||
          issued < toilets.dates[0] || issued > toilets.dates[1]) throw Error('Invalid open restroom row');
      const area = lookup({ lat, lon });
      if (area?.region !== region || area.name !== district || duplicate({ key: key(name), lat, lon })) continue;
      rows.push([designatedName(name), lat, lon]);
      index(name, lat, lon);
    }
  }
  return { ...toilets, rows };
}
