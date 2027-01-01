import { distance } from '../trails/line.js';

export const services = ['인증센터', '화장실', '급수대', '공기주입기'];
const normalize = s => s.normalize('NFC').replace(/[\s()-]/g, '').toLowerCase();
const label = value => typeof value === 'string' && value.length > 0 && value.length < 80;
const index = (n, limit) => Number.isInteger(n) && n >= 0 && n < limit;

export function prepare(data, translate) {
  if (data?.v !== 1 || !Array.isArray(data.areas) || !data.areas.every(label) ||
      !Array.isArray(data.roads) || data.roads.length !== 13 || !data.roads.every(label) ||
      !Array.isArray(data.points) || !data.points.length || data.points.length > 900) {
    throw Error('Invalid cycling index');
  }
  const areas = data.areas.map(translate);
  const roads = data.roads.map(translate);
  // Most stops only have a district and road. Normalize each combination
  // once, with a fresh cache for the current language and snapshot.
  const groups = new Map();
  const points = data.points.map(row => {
    if (!Array.isArray(row) || row.length < 6 || row.length > 7) throw Error('Invalid cycling row');
    const [y,x,road,area,mask,gap,centre] = row;
    if (!index(y,6000000) || !index(x,8000000) || !index(area,areas.length) ||
        !index(road,14) || !road || !index(mask,16) || !mask || !index(gap,251) ||
        (mask & 1 ? !label(centre) : row.length !== 6)) throw Error('Invalid cycling point');
    const name = centre ? translate(centre) : '';
    const key = area * roads.length + road - 1;
    let search = groups.get(key);
    if (search === undefined) {
      search = normalize([areas[area],data.areas[area],roads[road-1],data.roads[road-1]].join(' '));
      groups.set(key, search);
    }
    if (centre) search = normalize(name + ' ' + centre) + search;
    return { lat: 33+y/1e6, lon: 124+x/1e6, road, area, mask, gap, name, search };
  });
  return { points, areas, roads, rawAreas: data.areas, rawRoads: data.roads };
}

export function find(points, { road, required, query, origin }) {
  const terms = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  const rows = [];
  for (const point of points) {
    if (road && point.road !== road) continue;
    if ((point.mask & required) !== required || !terms.every(term => point.search.includes(term))) continue;
    rows.push({ point, metres: origin ? distance(origin, point) : null });
  }
  if (origin) rows.sort((a,b) => a.metres - b.metres);
  return rows;
}
