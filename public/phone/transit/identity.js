import { platformX, platformZ } from '../../app-ext/regional-transit/planner-walk.js';

// Local IDs such as HS82 and O123 are not national codes. The offline
// links build checks shared municipal tuples against the official stop
// register so no national lookup file is needed on the phone.
export function keyForArea(areaId) {
  if (areaId.startsWith('osm-')) return stop =>
    typeof stop.id === 'string' && /^n\d+$/.test(stop.id) ? stop.id : null;
  if (!areaId.startsWith('kr-')) return () => null;
  const prefix = areaId.endsWith('-goseong')
    ? 'goseong-' + areaId.slice(3, -8) + '-'
    : areaId.slice(areaId.lastIndexOf('-') + 1) + '-';
  return ({ id }) => {
    if (typeof id !== 'string' || !id.startsWith(prefix)) return null;
    const code = id.slice(prefix.length);
    return /^(?:[A-Z]{2}B\d{1,10}|K\d{9})$/.test(code) ? code : null;
  };
}

// Even for equal codes, retain distinct bays if the surveyed coordinates
// disagree or the game placed the shelters on different sides of the road.
export function samePlatform(a, b) {
  return a.name === b.name && a.lat === b.lat && a.lon === b.lon &&
    platformX(a) === platformX(b) && platformZ(a) === platformZ(b);
}
