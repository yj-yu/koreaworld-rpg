import { METRO_DATA } from './metro-data.js';

// Only these spellings differ between the metro collector and the planner.
// Keep the entire name. In 부산 even the exact name 동래 is shared by two stations.
const aliases = new Map([
  ['daegu/동대구', 'daegu/동대구역'],
  ['gwangju/광주송정', 'gwangju/광주송정역'],
  ['gwangju/학동,증심사입구', 'gwangju/학동증심사입구'],
  ['daejeon/대전역', 'daejeon/대전'],
]);
function stationKey(city, name) {
  const key = city + '/' + name;
  return aliases.get(key) || key;
}

// regionalStations() uses the first entrance in collector order.
// At 벡스코 that entrance is 322 m from the planner station centroid.
const MAX_OFFSET = 350;

export function regionalEntrances(stations, origin) {
  const result = new Map();
  if (!stations || !origin) return result;
  const { lat, lon, kx, kz } = origin;
  if (![lat, lon, kx, kz].every(Number.isFinite) || kx <= 0 || kz <= 0) return result;

  const candidates = new Map();
  for (const s of stations) {
    if (!s?.id || !s.region || !s.name || !Array.isArray(s.lines) ||
        !Number.isFinite(s.lat) || !Number.isFinite(s.lon)) continue;
    const key = stationKey(s.region, s.name);
    if (!candidates.has(key)) candidates.set(key, []);
    candidates.get(key).push(s);
  }

  // A transfer may have extra planner lines with no walkable geometry yet.
  const lineIds = METRO_DATA.lines.map(([, , name]) => name.replace(' ', '').replace('호선', ''));
  METRO_DATA.stations.forEach(([name, city, lines, coords], i) => {
    const [x, z] = coords || [];
    if (!lines?.length || !Number.isFinite(x) || !Number.isFinite(z)) return;
    const options = candidates.get(stationKey(city, name)) || [];
    const matches = options.filter(s => lines.every(line => s.lines.includes(lineIds[line])) &&
      Math.hypot((s.lon - lon) * kx - x, (lat - s.lat) * kz - z) <= MAX_OFFSET);
    if (matches.length !== 1) return;
    const { id } = matches[0];
    result.set(id, result.has(id) ? null : { id: city + i, x, z, lines: lines.map(line => lineIds[line]) });
  });
  for (const [id, entry] of result) if (!entry) result.delete(id);
  return result;
}
