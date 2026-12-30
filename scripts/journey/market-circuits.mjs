// Offline shortlist only. Distances are straight lines on the game map.
// A person still has to check public access, crossings and actual walking routes.
// node scripts/journey/market-circuits.mjs [--json]
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { CITY_DATA } from '../../public/journey/city-data.js';
import { PHOTO_DATA } from '../../public/journey/photo-data.js';
import { FOOD_DATA } from '../../public/journey/food-data.js';
import { MARKET_DATA } from '../../public/journey/market-data.js';
import { VIEW_DATA } from '../../public/journey/view-data.js';
import { VIEW_TOP } from '../../public/journey/view-top.js';
import { buildTours, REACH_M } from '../../public/journey/tour-core.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const MAX_SPOKE = 1500;
const MAX_LOOP = 4000;
const separated = metres => metres >= 2 * REACH_M;
const samePoint = (a, b) => Math.abs(a - b) < 1e-5;

function marketOwner(market, cities, directory) {
  const [name, province, lat, lon] = market;
  const matches = directory.filter(([n, , , a, b]) =>
    n === name && samePoint(a, lat) && samePoint(b, lon));
  // A directory match takes priority. Reject conflicting records instead of
  // assigning a county by its distance to a competing town across the border.
  const names = new Set(matches.map(row => row[1]));
  if (names.size > 1) return null;
  const owners = cities.filter(c => {
    const [sd, district] = c.id.split(' ');
    if (sd !== province || !district?.endsWith('군')) return false;
    return names.size ? names.has(c.id) : name.startsWith(district.slice(0, -1));
  });
  return owners.length === 1 ? { city: owners[0], source: names.size ? 'directory' : 'name' } : null;
}

export function marketCircuits({ cities, markets, tours, directory = [] }, project) {
  const served = new Set(tours.map(t => t.id));
  const best = new Map();
  const point = (name, lat, lon) => {
    const [x, z] = project(lat, lon);
    return { name, lat, lon, x, z };
  };
  for (const market of markets) {
    const owner = marketOwner(market, cities, directory);
    if (!owner || served.has(owner.city.id)) continue;
    const { city, source } = owner;
    const [name, , lat, lon, days] = market;
    const start = point(name, lat, lon);
    const withinCity = p => city.regions.some(([a, b, r]) => distance(point('', a, b), p) <= r * 1000);
    if (!withinCity(start)) continue;
    const nearby = [];
    for (const [label, kind, a, b] of city.spots) {
      if (!['l', 'p'].includes(kind) || label === name) continue;
      const spot = point(label, a, b);
      const d = distance(start, spot);
      if (separated(d) && d <= MAX_SPOKE && withinCity(spot)) nearby.push(spot);
    }
    // With two landmarks and a fixed market the reverse order costs the
    // same. Assess all pairs so a close pair of overlapping stops cannot
    // hide a valid, slightly farther alternative.
    nearby.sort((a, b) => distance(start, a) - distance(start, b) || compare(a.name, b.name));
    for (let i = 0; i < nearby.length; i++) for (let j = i + 1; j < nearby.length; j++) {
      const a = nearby[i], b = nearby[j];
      const gap = distance(a, b);
      if (a.name === b.name || !separated(gap)) continue;
      const legs = [distance(start, a), gap, distance(start, b)];
      const length = legs.reduce((sum, n) => sum + n, 0);
      if (length > MAX_LOOP) continue;
      const old = best.get(city.id);
      if (old && (old.length < length || (old.length === length && old.stops[0].name <= name))) continue;
      best.set(city.id, { id: city.id, source, days, stops: [start, a, b], legs, length });
    }
  }
  return [...best.values()].sort((a, b) => a.length - b.length || compare(a.id, b.id));
}

export function report() {
  const read = url => JSON.parse(readFileSync(url, 'utf8'));
  const { origin: o } = read(new URL('../../public/chunks/manifest.json', import.meta.url));
  const project = (a, b) => [(b - o.lon) * o.kx, (o.lat - a) * o.kz];
  const directory = new URL('../../public/data/market-directory.json', import.meta.url);
  const src = { cities: CITY_DATA.cities, photo: PHOTO_DATA.cities, food: FOOD_DATA.cities,
    views: VIEW_DATA.views, tops: VIEW_TOP };
  return marketCircuits({ cities: src.cities, markets: MARKET_DATA.markets,
    tours: buildTours(src, project), directory: existsSync(directory) ? read(directory).rows : [] }, project);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = report();
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify({ estimated: true, units: 'game metres, straight line', candidates: rows }, null, 2));
  } else {
    console.log('시군 | 시장 및 명소 후보 | 장날 끝자리 | 직선 거리 합계(추정) | 소속 근거');
    for (const r of rows) {
      console.log([r.id, r.stops.map(s => s.name).join(' → '), r.days.join(', '),
        Math.round(r.length) + ' m', r.source === 'name' ? '이름 추정' : '시장 목록'].join(' | '));
    }
  }
}
