import { chain, decodeLine } from './line.js';
import { stopKinds } from './stops.js';

function check(ok) {
  if (!ok) throw Error('Invalid trail data');
}
const text = value => typeof value === 'string' && value.length <= 240;
const meter = n => Number.isInteger(n) && n >= 0 && n <= 1000000;
const inBounds = (x, y) => Number.isInteger(x) && Number.isInteger(y)
  && x >= 12400000 && x <= 13200000 && y >= 3300000 && y <= 3900000;

export function readIndex(data) {
  if (data?.version !== 1) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Incompatible trail catalog');
  }
  const { routes, regions } = data;
  check(Array.isArray(routes) && routes.length && routes.length <= 1500);
  check(Array.isArray(regions) && regions.every(p => Array.isArray(p) && p.length === 2 && p.every(text)));
  const ids = new Set();
  for (const route of routes) {
    const { id, name, en, kind, legs, pages } = route;
    check(/^r\d+$/.test(id) && !ids.has(id));
    ids.add(id);
    check(text(name) && name && text(en) && ['hiking', 'foot', 'bicycle'].includes(kind));
    check(Array.isArray(pages) && pages.every(key => /^[a-f0-9]{16}$/.test(key)));
    check(Array.isArray(legs) && legs.length && legs.length <= 1000);
    for (const [length, x, y, areas, stops, page, up, down] of legs) {
      check(meter(length) && length > 0 && inBounds(x, y) && meter(stops));
      check(Number.isInteger(page) && pages[page]);
      check(areas.length && areas.every(i => Number.isInteger(i) && regions[i]));
      check(up === null && down === null || meter(up) && meter(down));
    }
  }
  return data;
}

function pin(row, lengthM) {
  const [kind, name, en, lon, lat, alongM, distanceM, id] = row;
  check(Object.hasOwn(stopKinds, kind) && text(name) && text(en) && text(id));
  check(inBounds(lon, lat) && meter(distanceM) && meter(alongM) && alongM <= lengthM + 4);
  return { kind, name, en, lon: lon / 1e5, lat: lat / 1e5,
    alongM: Math.min(lengthM, alongM), distanceM, id };
}

export function readSection(route, index, page) {
  const [lengthM, , , areas, count, , gainM, lossM] = route.legs[index];
  const { line, pins, profile, surface, tolerance } = page[index];
  const points = decodeLine(line);
  check(pins.length === count && pins.length <= 500);
  check(Array.isArray(surface) && surface.length === 3 && surface.every(meter));
  check(profile == null ? gainM === null : Array.isArray(profile) && profile.length >= 2
    && profile.length <= 200 && profile.every(m => Number.isFinite(m) && m >= -100 && m <= 3000));
  const [pavedM, unpavedM, stepsM] = surface;
  return { points, lengthM, areas, gainM, lossM, profile, tolerance,
    pavedM, unpavedM, stepsM, stops: pins.map(p => pin(p, lengthM)), ...chain(points, lengthM) };
}
