// Stops that belong to one place: both sides of a road, and stops in a row along the grounds or through a quarter of baths.
import { cemeteryOf, springOf, WORDS } from './names.mjs';

export const LINK = { spring: 450, cemetery: 800 }; // metres between two stops of one place
const SUPPORT = 1500; // metres within which another stop has to name a spring for a bare 온천 to count
const NAMED = /[가-힣]온천(?!리|교)/;

/** Groups of points of which each is at most `link` metres from another one of its group. Keeps the order of the list */
export function linked(points, link) {
  const groups = [];
  for (const p of points) {
    const near = groups.filter(g => g.some(q => Math.hypot(p.x - q.x, p.z - q.z) <= link));
    if (!near.length) {
      groups.push([p]);
      continue;
    }
    const [first, ...rest] = near;
    first.push(p);
    for (const g of rest) {
      first.push(...g);
      groups.splice(groups.indexOf(g), 1);
    }
  }
  return groups;
}

/** The name most stops give, of equals the longest, which says most */
function commonName(group) {
  const count = new Map();
  for (const { place } of group) count.set(place.name, (count.get(place.name) || 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length || (a[0] < b[0] ? -1 : 1))[0][0];
}

function placesOf(found, link) {
  return linked(found, link).map(group => ({
    name: commonName(group),
    x: group.reduce((s, p) => s + p.x, 0) / group.length,
    z: group.reduce((s, p) => s + p.z, 0) / group.length,
    stops: group.map(({ x, z, name }) => ({ x, z, name })),
    places: group.map(p => p.place),
  }));
}

/** { places, dropped }: dropped are the names that hold the word but mean something else */
export function springs(stops) {
  const about = stops.filter(s => WORDS.spring.test(s.name));
  const found = [];
  const dropped = [];
  for (const s of about) {
    const place = springOf(s.name);
    const known = place && (place.said || about.some(q => q !== s && NAMED.test(q.name) && Math.hypot(q.x - s.x, q.z - s.z) < SUPPORT));
    if (known) found.push({ ...s, place });
    else dropped.push(s.name);
  }
  return { places: placesOf(found, LINK.spring), dropped };
}

export function cemeteries(stops) {
  const found = [];
  const dropped = [];
  for (const s of stops) {
    if (!WORDS.cemetery.test(s.name)) continue;
    const place = cemeteryOf(s.name);
    if (place) found.push({ ...s, place });
    else dropped.push(s.name);
  }
  const places = placesOf(found, LINK.cemetery).map(p => ({ ...p, memorial: p.places.some(q => q.memorial) }));
  return { places, dropped };
}
