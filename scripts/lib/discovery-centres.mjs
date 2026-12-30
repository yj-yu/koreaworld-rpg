// Only for atlas landmarks whose named municipality has no atlas region.
// Official stops from data/bus/README.md, public datasets 15067528 and
// 15106249. The centre of an arrival circle is an estimate, not a boundary.
import { nationalStops } from '../bus/lib.mjs';

// Some records have the merged province only, others use former spellings.
const aliases = new Map([
  ['전남', ['전남광주통합특별시']],
  ['전북', ['전라북도']],
  ['강원', ['강원도']],
]);

export function arrivalCentre(province, full, district, places, distance, stops = nationalStops()) {
  const stem = district.slice(0, -1);
  const names = [district + '청', stem + '시외버스터미널', stem + '터미널'];
  const areas = [full, ...(aliases.get(province) || [])];
  const groups = names.map(() => []);
  for (const s of stops) {
    const rank = names.indexOf(s.name);
    if (rank < 0) continue;
    const [region, city] = s.city.split(' ');
    if (!areas.includes(region) || city && city !== district) continue;
    if (!places.some(p => distance(s.lat, s.lon, p.lat, p.lon) < 30000)) continue;
    groups[rank].push(s);
  }
  const group = groups.find(g => g.length);
  if (!group) return null;
  const mean = key => group.reduce((sum, s) => sum + s[key], 0) / group.length;
  const lat = mean('lat'), lon = mean('lon');
  // Opposite platforms are useful together. Reject ambiguous distant stops.
  if (group.some(s => distance(s.lat, s.lon, lat, lon) > 150)) return null;
  return [lat, lon, 2]; // 2 km around the town centre, never the whole county
}

// The heritage pass already supplies these cities and their complete stamp
// lists. Refine only the default government point, after station selection.
export function anchorMissingCentres(cities, atlas, full, distance) {
  const known = new Set(atlas.regions.map(([province, district]) =>
    province + ' ' + district.split(/[\s,]/)[0]));
  const missing = new Map();
  for (const [, id, , lat, lon] of atlas.places) {
    if (known.has(id) || !/^[가-힣]+ [가-힣]+[시군]$/.test(id)) continue;
    if (!missing.has(id)) missing.set(id, []);
    missing.get(id).push({ lat, lon });
  }
  for (const city of cities) {
    const places = missing.get(city.id);
    if (!places || city.regions.length !== 1 || city.regions[0][2] !== 4) continue;
    const [province, district] = city.id.split(' ');
    const centre = arrivalCentre(province, full[province], district, places, distance);
    if (!centre) throw Error('Missing or ambiguous discovery centre for ' + city.id);
    // A smaller arrival circle must not remove stops from existing tours.
    city.tourRegion = city.regions[0];
    city.lat = Math.round(centre[0] * 1e5) / 1e5;
    city.lon = Math.round(centre[1] * 1e5) / 1e5;
    city.regions = [[city.lat, city.lon, centre[2]]];
  }
}
