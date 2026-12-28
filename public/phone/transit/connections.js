// Reuse the journey game's rail stations, intercity bays and ferry landing
// points. These are wayfinding targets, not claims of through ticketing.
import { RAIL_DATA } from '../../journey/rail-data.js';
import { TERMINALS } from '../../traffic-ext/terminals.js';
import { FERRIES } from '../../traffic-ext/ferries-data.js';

const stationKey = name => name.replace(/\s+/g, '').replace(/역$/, '');
const railDetails = RAIL_DATA.stations.map((_, i) =>
  RAIL_DATA.lines.filter(([, , calls]) => calls.includes(i)).map(([, title]) => title).join(', '));

export function connections(project, hubs = []) {
  const points = [], unique = new Set(), rail = new Map();
  function add(kind, name, [x, z], detail = '', reach) {
    if (!Number.isFinite(x) || !Number.isFinite(z) || !name) return;
    const key = JSON.stringify([kind, name, x, z]);
    if (unique.has(key)) return;
    unique.add(key);
    if (kind === 'station') {
      const station = stationKey(name);
      if (detail) {
        if (!rail.has(station)) rail.set(station, []);
        rail.get(station).push({ x, z, detail });
      } else {
        // A station hall may be closer than the route marker. Keep its
        // coordinates for navigation, but carry the rail lines across only
        // when both the name and location identify the same station.
        const match = rail.get(station)?.filter(s => Math.hypot(s.x - x, s.z - z) <= 180);
        if (match?.length === 1) detail = match[0].detail;
      }
    }
    const point = { kind, name, x, z, detail };
    if (reach != null) point.reach = reach;
    points.push(point);
  }
  for (const [i, [name, lat, lon]] of RAIL_DATA.stations.entries()) {
    add('station', name, project(lat, lon), railDetails[i]);
  }
  for (const bay of TERMINALS) add('coach', bay.n, project(bay.lat, bay.lon));
  for (const route of FERRIES.routes) {
    for (const berth of [route.a, route.b]) add('port', route.city, berth.land);
  }
  for (const [kind, name, lat, lon, , reach] of hubs) {
    if (['station', 'coach', 'port'].includes(kind)) add(kind, name, project(lat, lon), '', reach);
  }
  return points;
}

export function nearbyConnections(stop, points, radius = 650) {
  const byKind = new Map();
  for (const point of points) {
    const meters = Math.hypot(stop.x - point.x, stop.z - point.z);
    if (!Number.isFinite(meters) || meters > radius || meters > (point.reach ?? radius) ||
        meters >= (byKind.get(point.kind)?.meters ?? Infinity)) continue;
    byKind.set(point.kind, { point, meters });
  }
  return [...byKind.values()].sort((a, b) => a.meters - b.meters);
}
