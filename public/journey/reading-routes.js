// Both pages use integral world coordinates. The accepted z range spans
// 705,000 metres, so this stride keeps each x column distinct and all
// keys exact in a JS number. Unlocated yearbook entries have no stop.
const key = (x,z) => x*1000000+z;

export function routesByLibrary(pins) {
  const routes = new Map();
  for (const [x,z,id] of pins) routes.set(key(x,z),id);
  return row => row.yearbook ? undefined : routes.get(key(row.x,row.z));
}
