import { keyForArea, samePlatform } from './identity.js';

// Built only while joining two areas. Never retain a map per region.
function sharedIndex(left, right) {
  const common = new Map();
  if (left.id.startsWith('osm-') !== right.id.startsWith('osm-')) return () => undefined;
  const leftKey = keyForArea(left.id), rightKey = keyForArea(right.id);
  for (const stop of left.stops) {
    const key = leftKey(stop);
    if (key) common.set(key, stop);
  }
  return stop => {
    const known = common.get(rightKey(stop));
    return known && samePlatform(known, stop) ? known.index : undefined;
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
  for (const r of right.routes) {
    routes.push({ ...r, areaId: right.id, areaName: right.name, stops: r.stops.map(i => mapped[i].index) });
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

export function linkedAreas(regions, areaId) {
  const index = new Map(regions.map(a => [a.id, a]));
  return (index.get(areaId)?.links || []).flatMap(link => {
    const area = index.get(link.id);
    return area && area.id !== areaId && link.same + link.walk > 0 ? [{ ...area, ...link }] : [];
  }).sort((a, b) => b.same - a.same || b.walk - a.walk || a.name.localeCompare(b.name, 'ko'));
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
