import { keyForArea, samePlatform } from './identity.js';

// Built only while joining two areas. Never retain a map per region.
function sharedIndex(left, right) {
  if (!left.stops.length || left.id.startsWith('osm-') !== right.id.startsWith('osm-')) return () => undefined;
  const leftKey = keyForArea(left.id), rightKey = keyForArea(right.id);
  // Candidates must have identical survey coordinates. Bucket those first
  // so distant platforms never need their operator prefixes stripped.
  // Zero terminates each chain. Use wider indices before index + 1 wraps.
  const n = left.stops.length;
  const Index = n <= 65535 ? Uint16Array : Uint32Array;
  const links = new Index(2 * n);
  const scale = n / 4294967296;
  const bucket = stop => {
    const north = Math.imul(stop.lat * 1e6, 0x9e3779b1);
    const east = Math.imul(stop.lon * 1e6, 0x85ebca6b);
    return Math.floor(((north ^ east) >>> 0) * scale);
  };
  for (let i = 0; i < n; i++) {
    const slot = bucket(left.stops[i]);
    links[n + i] = links[slot];
    links[slot] = i + 1;
  }
  return stop => {
    for (let i = links[bucket(stop)] - 1; i >= 0; i = links[n + i] - 1) {
      const known = left.stops[i];
      if (known.lat !== stop.lat || known.lon !== stop.lon) continue;
      const key = rightKey(stop);
      if (!key) return;
      if (key === leftKey(known) && samePlatform(known, stop)) return known.index;
    }
  };
}

// Keep indices of the first area intact. A view's stops carry the combined
// indices so the directory never needs to search a flattened national list.
export function joinAreas(left, right) {
  if (right.id === left.id || left.parts || right.parts) throw Error('Expected two distinct areas');
  if (left.serviceDate && right.serviceDate && left.serviceDate !== right.serviceDate) {
    throw Error('Different service dates');
  }
  const stops = left.stops.slice();
  const shared = sharedIndex(left, right);
  const mapped = right.stops.map(s => {
    const existing = shared(s);
    // Directory searches and saved bookmarks use the native ID even
    // when the planner boards both operators at a single global index.
    if (existing != null) return s.id === stops[existing].id ? stops[existing] : { ...s, index: existing };
    const added = { ...s, index: stops.length };
    stops.push(added);
    return added;
  });
  const routes = left.routes.map(r => ({ ...r, areaId: left.id, areaName: left.name }));
  // A view costs more than a short list. Pack only long sequences into
  // one owned column, and never narrow an index beyond the 16-bit range.
  const minimum = 48;
  let total = 0, cursor = 0;
  if (stops.length <= 65536) {
    for (const r of right.routes) if (r.stops.length >= minimum) total += r.stops.length;
  }
  const calls = total ? new Uint16Array(total) : null;
  for (const r of right.routes) {
    const n = r.stops.length;
    const sequence = calls && n >= minimum ? calls.subarray(cursor, cursor + n) : new Array(n);
    if (calls && n >= minimum) cursor += n;
    for (let i = 0; i < n; i++) sequence[i] = mapped[r.stops[i]].index;
    routes.push({ ...r, areaId: right.id, areaName: right.name, stops: sequence });
  }
  return {
    id: left.id, name: left.name, areaNames: [left.name, right.name],
    source: [...new Set([left.source, right.source])].join(', '),
    serviceDate: left.serviceDate || right.serviceDate,
    hubs: [...(left.hubs || []), ...(right.hubs || [])],
    parts: [left, right], views: [left, { ...right, stops: mapped }],
    stops, routes
  };
}

export function areaView(pack, id) {
  if (!pack.parts) return pack;
  return pack.views.find(area => area.id === id);
}

// The catalog reorders rows by distance. Keep manifest offsets local to
// this directory and use stable area IDs in saved journeys.
function visitLinks(regions, areaId, visit) {
  const origin = regions.find(a => a.id === areaId);
  if (!origin) return false;
  const rows = origin.transfers;
  if (rows == null) {
    // Installed offline directories can predate the compact format.
    return origin.links?.some(({ id, same, walk }) => {
      const area = regions.find(a => a.id === id);
      return area && area !== origin && same + walk > 0 && visit(area, same, walk);
    }) || false;
  }
  if (!Array.isArray(rows) || rows.length % 3) return false;
  for (let i = 0; i < rows.length; i += 3) {
    const slot = rows[i], same = rows[i + 1], walk = rows[i + 2];
    if (!Number.isSafeInteger(slot) || slot < 0 || slot >= regions.length ||
        !Number.isSafeInteger(same) || !Number.isSafeInteger(walk) ||
        same < 0 || walk < 0 || same + walk === 0) continue;
    const area = regions[slot].slot == null ? regions[slot] : regions.find(a => a.slot === slot);
    if (area && area !== origin && visit(area, same, walk)) return true;
  }
  return false;
}

export function hasLink(regions, from, to) {
  return visitLinks(regions, from, area => area.id === to);
}

export function linkedAreas(regions, areaId) {
  const result = [];
  visitLinks(regions, areaId, (area, same, walk) => {
    result.push({ ...area, same, walk });
  });
  return result.sort((a, b) => b.same - a.same || b.walk - a.walk || a.name.localeCompare(b.name, 'ko'));
}

// After an interchange the active area may be the second one. Recover
// its native index before dropping the previous area and its worker.
export function detach(pack, areaId, origin) {
  if (!pack.parts) return { pack, origin };
  const i = pack.parts.findIndex(a => a.id === areaId);
  if (i < 0) throw Error('Area missing');
  const local = pack.views[i].stops.findIndex(s => s.index === origin);
  if (local < 0) throw Error('Origin missing');
  return { pack: pack.parts[i], origin: local };
}
