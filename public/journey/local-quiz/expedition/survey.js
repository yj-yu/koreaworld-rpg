// Use the same microdegree rows as the city tours. The measured values for
// these exercises are estimates in a local plane, not road or footpath lengths.
import { ROUTES } from '../../tour-data.js';
import { int } from './kit.js';

// Tour codes combine gardens, parks and protected trees under g, and
// include observatories and exhibition halls alongside museums under a.
const kind = {
  m: 'market', h: 'heritage stop', g: 'green space', a: 'cultural venue',
  b: 'library', l: 'landmark', tree: 'tree site', tomb: 'burial site',
  v: 'viewpoint', p: 'photo stop', f: 'food stop',
};

export function survey(cityId, en, random) {
  const row = ROUTES.find(r => r[0] === cityId);
  if (!row) return null;
  const n = (row.length - 1) / 4;
  if (n < 3 || !Number.isInteger(n)) return null;
  const start = int(0, n - 1, random), direction = int(0, 1, random) ? 1 : -1;
  const points = [];
  for (let i = 0; i < 3; i++) {
    const at = 1 + 4 * ((start + direction * i + n) % n);
    const lat = row[at] / 1e6, lon = row[at + 1] / 1e6;
    const type = row[at + 2], name = row[at + 3];
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !Object.hasOwn(kind, type) || !name) return null;
    // Use a letter as well as the type. Several stops can share a category.
    const label = 'ABC'[i] + ' ' + (en ? kind[type] : name);
    points.push({ lat, lon, label });
  }
  const origin = points[0];
  const lonScale = 111000 * Math.cos(origin.lat * Math.PI / 180);
  for (const p of points) {
    p.east = Math.round((p.lon - origin.lon) * lonScale);
    p.north = Math.round((p.lat - origin.lat) * 111000);
  }
  const legs = points.map((p, i) => {
    const q = points[(i + 1) % 3];
    const east = q.east - p.east, north = q.north - p.north;
    return { east, north, meters: Math.round(Math.hypot(east, north)) };
  });
  return legs.every(l => l.meters > 0) ? { points, legs } : null;
}
