import { readFileSync } from 'node:fs';
import { DIR, clean, nationalStops } from './lib.mjs';
import { PASS } from '../lib/bus-place.mjs';
import { xz } from '../lib/korea-cells.mjs';

// Reviewed coast gaps in the SGIS coverage. MOLIT 15067528, TS 15106249 (K IDs) and the
// municipal files must still agree on ID, exact name, position and county.
// Never use the operator or the nearest municipal centre as a proxy.
const counties = {
  'gyeongbuk/uljin': ['경북 울진군', '경상북도 울진군', ['TSB372000509']],
  'gyeongbuk/ulleung': ['경북 울릉군', '경상북도 울릉군', [
    'TSB373000023', 'TSB373000024', 'TSB373000048', 'TSB373000057',
    'TSB373000013', 'TSB373000014', 'TSB373000058', 'TSB373000060',
    'TSB373000062', 'TSB373000027', 'TSB373000056', 'TSB373000028',
    'TSB373000055', 'TSB373000008'
  ]],
  'jeolla/jangheung': ['전남 장흥군', '전남광주통합특별시 장흥군',
    ['TSB335000115', 'K335000013', 'TSB335000012', 'TSB335000126']],
  'jeolla/goheung': ['전남 고흥군', '전남광주통합특별시 고흥군',
    ['TSB332001357', 'TSB332001375', 'TSB332001235', 'TSB332001094']]
};
const catalogs = new Map();
function catalog(key) {
  if (catalogs.has(key)) return catalogs.get(key);
  const [city, full, ids] = counties[key];
  const input = JSON.parse(readFileSync(DIR + '/routes/' + key + '.json'));
  if (input.city !== city || !input.sources?.length ||
      !input.sources.every(s => s.license === '이용허락범위 제한 없음')) {
    throw Error('Recheck coastal stop sources for ' + key);
  }
  const selected = new Set(ids), official = new Map(), counts = new Map();
  for (const stop of nationalStops()) if (selected.has(stop.id)) {
    official.set(stop.id, official.has(stop.id) ? null : stop);
  }
  for (const [id] of input.stops) counts.set(id, (counts.get(id) || 0) + 1);
  const checked = input.stops.map(([id, name, lat, lon]) => {
    const point = official.get(id);
    if (!point || counts.get(id) !== 1 || point.name !== name || point.lat !== lat || point.lon !== lon ||
        (point.city !== full && !(id === 'K335000013' && point.city === '장흥군'))) return;
    const [x, z] = xz(lon, lat);
    return { id, name, x, z, label: city.replace(' ', '|') };
  });
  const routes = new Map();
  for (const route of input.routes) {
    if (!route.stops.some(i => checked[i])) continue;
    const calls = route.stops.filter(i => !PASS.test(clean(input.stops[i][1])));
    routes.set(String(route.id), calls.map(i => checked[i]));
  }
  catalogs.set(key, routes);
  return routes;
}

// Resolve the ordinal in every fragment using this exact platform. A
// single unknown call or disagreement leaves the original fallback intact.
export function coastalStop(region, tile, index, locate) {
  const [u, v, , , name] = tile.s[index];
  let match;
  for (const route of tile.r) {
    const colon = route[0].indexOf(':'), key = region + '/' + route[0].slice(0, colon);
    for (const part of route[10] || []) for (let i = 2; i < part.length; i++) {
      if (part[i] !== index) continue;
      if (!Object.hasOwn(counties, key)) return;
      const point = catalog(key).get(route[0].slice(colon + 1))?.[part[0] + i - 2];
      if (!point || point.name !== name || (match && match.id !== point.id) ||
          Math.hypot(point.x - u / 10, point.z - v / 10) > 25) return;
      match = point;
    }
  }
  if (!match) return;
  const original = locate(match.x, match.z);
  if (!original || original.startsWith(match.label + '|')) return match.label;
}
