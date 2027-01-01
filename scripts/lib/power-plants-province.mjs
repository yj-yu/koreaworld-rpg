// Which province and city or county a plant stands in, for scripts/bake-power-plants.mjs.
// The repository has no boundary polygons, so the bake asks the two lookups the game itself uses and every answer is an estimate:
// 1. 'dong': the nearest representative point of an administrative dong within about 4 km (public/app-ext/kr-dongs.js over
//    public/data/kr-dong-points.json, about 94 % right against buildings at dong level). This is what the place board shows the player.
// 2. 'nearest': farther from any dong point (sea walls, reclaimed land, dams in the hills), the city or county of
//    public/data/gov/korea-gov.json whose centre is nearest once the distance is divided by the square root of its area
//    (the arithmetic of sggOf in public/lib/age-fare.js).
import { createDongs } from '../../public/app-ext/kr-dongs.js';

export const SIDO = Object.freeze(['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주']);

// korea-gov.json files the five districts of Gwangju and the counties of South Jeolla under one merged unit: split them again for the 17 rows the economy and climate models use.
export function sidoOfUnit(unit) {
  const short = unit.short === '전남광주' ? (unit.type === '구' ? '광주' : '전남') : unit.short, i = SIDO.indexOf(short);
  if (i < 0) throw new Error(`unknown province ${unit.short} of ${unit.name}`);
  return i;
}

// Same arithmetic as sggOf, returning the unit (names like 서구 repeat across cities)
export function nearestUnit(units, lat, lon) {
  let best = null, bd = Infinity;
  for (const u of units) { const q = Math.hypot(u.lat - lat, (u.lon - lon) * 0.81) / Math.sqrt(u.area || 100); if (q < bd) { bd = q; best = u; } }
  return best;
}

// dongPoints = kr-dong-points.json, units = korea-gov.json units. Returns plant => { sido: index into SIDO, sgg, by: 'dong' | 'nearest' }
export function createAssigner(dongPoints, units) {
  if (dongPoints.sido.join() !== SIDO.join()) throw new Error('kr-dong-points.json lists the provinces in another order');
  const dongs = createDongs(dongPoints);
  return ({ lat, lon }) => {
    const hit = dongs.at(lat, lon);
    if (hit) return { sido: SIDO.indexOf(hit.sido), sgg: hit.gu, by: 'dong' };
    const unit = nearestUnit(units, lat, lon);
    return { sido: sidoOfUnit(unit), sgg: unit.name, by: 'nearest' };
  };
}
