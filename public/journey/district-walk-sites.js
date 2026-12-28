// Interleave the tree, heritage and album indices. Check a signature too:
// a reordered pack must never silently send players to the wrong point.
export function readWalkSite(id, ref, packs) {
  const i = Math.floor(ref / 3), district = id.split(' ')[1];
  if (!Number.isSafeInteger(ref) || ref < 0 || !district) return null;
  if (ref % 3 === 0) {
    const [county, village, species, , age, height, , lat, lon] = packs.trees?.[i] || [];
    if (county !== district || !village || !species || !(age > 0 && height > 0)) return null;
    return { name: [county, village, species].join(' '), kind: 'tree', icon: '🌳', species, age, height, lat, lon };
  }
  if (ref % 3 === 1) {
    const [, county, name, type, lat, lon] = packs.heritage?.[i] || [];
    if (county !== district || !type || type === 'tomb') return null;
    return { name, kind: 'h', icon: '🏛️', type, lat, lon };
  }
  const [city, , name, , lat, lon] = packs.photos?.[i] || [];
  if (city !== id) return null;
  return { name, kind: 'p', icon: '📸', lat, lon };
}

export function signature(sites) {
  let sum = 0;
  for (const s of sites) {
    const key = [s.name, s.kind, s.lat, s.lon].join('|');
    for (let i = 0; i < key.length; ++i) sum = Math.imul(sum, 31) + key.charCodeAt(i) | 0;
  }
  return sum >>> 0;
}

export const walkId = city => 'district:walk:' + city;
export const visitedCity = (id, done) => Object.hasOwn(done, id) || Object.hasOwn(done, 'district:' + id);
