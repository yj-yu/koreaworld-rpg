// Projected positions in the running game are the only source. No second regional
// catalogue, reward state, landmarks on the scene or per-frame work.
export const DISCOVERY = 1, PHOTO = 2, MARKET = 4, VIEW = 8, TASTING = 16;
export const ALL = DISCOVERY | PHOTO | MARKET | VIEW | TASTING;
export const ACTIVITIES = [
  [DISCOVERY, '발견 지점'], [PHOTO, '사진 명소'], [MARKET, '장날 노점'], [VIEW, '정상 전망'], [TASTING, '지역 맛보기'],
];

export function cityOrigins(cities) {
  const origins = new Map();
  for (const city of cities) {
    const area = city.regions?.[0];
    if (!area || !Number.isFinite(area.x) || !Number.isFinite(area.z)) continue;
    origins.set(city.id, { x: area.x, z: area.z, name: city.id });
  }
  return origins;
}

// Existing photo spots often double as discovery sites. Only combine identical
// targets. A distant summit above a photo spot needs its own game coordinates.
export function nearbyStops(cd, { origin, radius, mask, date }) {
  if (!mask || !Number.isFinite(radius) || radius <= 0) return [];
  const byPoint = new Map(), limit = radius * radius;
  function add(kind, item, x = item.x, z = item.z) {
    const dx = x - origin.x, dz = z - origin.z;
    if (!Number.isFinite(dx + dz) || Math.abs(dx) > radius || dx * dx + dz * dz > limit) return;
    const key = Math.round(x * 100) + '/' + Math.round(z * 100);
    const known = byPoint.get(key);
    if (known) {
      known.mask |= kind;
      if (kind === MARKET || kind === TASTING) known.name = item.name;
      if (kind === TASTING) known.dish = item.dish;
      return;
    }
    byPoint.set(key, { key, name: item.name, x, z, mask: kind, distance: Math.hypot(dx, dz), dish: item.dish });
  }
  if (mask & DISCOVERY) {
    for (const city of cd.core.cities) for (const spot of city.spots) add(DISCOVERY, spot);
  }
  if (mask & PHOTO) {
    for (const spot of cd.photo.spots) add(PHOTO, spot);
    for (const spot of cd.scenic) add(PHOTO, spot);
  }
  if (mask & MARKET) {
    for (const market of cd.market.today(date)) add(MARKET, market);
  }
  if (mask & VIEW) {
    for (const view of cd.view.views) add(VIEW, view, view.tx, view.tz);
  }
  if (mask & TASTING) {
    for (const spot of cd.tasting?.spots || []) add(TASTING, spot);
  }
  return [...byPoint.values()].sort((a, b) => a.distance - b.distance || (a.key < b.key ? -1 : 1));
}
