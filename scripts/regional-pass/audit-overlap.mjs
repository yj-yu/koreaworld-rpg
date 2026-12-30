// Review candidates are not automatic data errors. Shared terminals, village
// names and opposing bus platforms can all be genuine. Exact repeats with the
// same labels are distinguished from conflicting labels at one location.
import { meters } from './heritage-geo.mjs';

function normalized(value) {
  return value.normalize('NFC').toLowerCase().replace(/[\s'’.,()-]/gu, '');
}

function labelKey(point, lang) {
  let text = point[lang];
  if (point.category === 'bus') {
    text = text.replace(/, (?:[0-9-]+번 환승|change to [0-9-]+)$/i, '');
  }
  return normalized(text);
}

function group(items, key) {
  const result = new Map();
  for (const item of items) {
    const value = key(item);
    if (!result.has(value)) result.set(value, []);
    result.get(value).push(item);
  }
  return result;
}

function coordinate(point) {
  return point.lat + ',' + point.lon;
}

function matchingGroups(points, lang) {
  const other = lang === 'ko' ? 'en' : 'ko';
  const collisions = [];
  for (const items of group(points, p => labelKey(p, lang)).values()) {
    if (items.length < 2) continue;
    const translations = group(items, p => labelKey(p, other));
    const locations = group(items, coordinate);
    if (translations.size === 1 && locations.size === 1) continue;
    let widest = 0;
    for (const a of items) {
      for (const b of items) widest = Math.max(widest, meters(a, b));
    }
    collisions.push({
      label: items[0][lang],
      refs: items.map(p => p.ref),
      areas: [...new Set(items.map(p => p.area))],
      translations: [...translations.values()].map(g => g[0][other]),
      coordinates: locations.size,
      spreadM: Math.round(widest),
    });
  }
  return collisions.sort((a, b) => b.spreadM - a.spreadM);
}

export function compareNames(points) {
  const aliases = [];
  for (const [location, items] of group(points, coordinate)) {
    if (items.length < 2) continue;
    const labels = group(items, p => labelKey(p, 'ko') + '|' + labelKey(p, 'en'));
    if (labels.size > 1) aliases.push({
      location,
      refs: items.map(p => p.ref),
      variants: [...labels.values()].map(([p]) => [p.ko, p.en]),
    });
  }
  return {aliases, korean: matchingGroups(points, 'ko'), english: matchingGroups(points, 'en')};
}

// Bucket using the game projection. All intersecting equal-radius circles
// must lie in the same or one of the eight neighboring diameter-sized cells.
export function intersections(points, reach) {
  if (!(Number.isFinite(reach) && reach > 0)) throw RangeError('Invalid visit radius');
  const width = 2 * reach;
  const cells = new Map();
  const overlaps = [];
  for (const point of points) {
    const x = Math.floor(point.x / width), z = Math.floor(point.z / width);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const candidates = cells.get([x + dx, z + dz].join());
        if (!candidates) continue;
        for (const other of candidates) {
          const gap = Math.hypot(point.x - other.x, point.z - other.z);
          if (gap > width) continue;
          const sameRoute = point.id === other.id;
          const adjacent = sameRoute && Math.abs(point.index - other.index) === 1;
          overlaps.push({
            refs: [other.ref, point.ref],
            gameMeters: Math.round(gap * 100) / 100,
            sameRoute, adjacent,
            samePosition: coordinate(point) === coordinate(other),
          });
        }
      }
    }
    const key = [x, z].join();
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(point);
  }
  return overlaps;
}

export function repeatedPaths(routes) {
  const paths = new Map();
  const matches = [];
  for (const {id, points} of routes) {
    const order = points.map(coordinate);
    const direct = order.join('|');
    const reverse = order.reverse().join('|');
    const previous = paths.get(direct) || paths.get(reverse);
    if (previous) matches.push({id, previous, reversed: !paths.has(direct)});
    else paths.set(direct, id);
  }
  return matches;
}
