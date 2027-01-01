// This measures game map distances to registered platforms. No inference
// about route order, service or pedestrian access is made from proximity.
import { clean } from '../bus/lib.mjs';
import { xz } from '../lib/korea-cells.mjs';
import { consistentArea } from './hamlet-names.mjs';

export const radius = 300;
const cell = x => Math.floor(x / radius);
const validLabel = s => typeof s === 'string' && s.length <= 44 && /[가-힣]/.test(s)
  && !/[<>|\p{Cc}\p{Cf}]|폐지|미정차|임시|가상|운행종료|미사용|미운영/u.test(s);

// Evaluate the more expensive boundary and terrain checks only for stops
// within walking scale of a hall. An ID repeated in the register is ambiguous.
export function platforms(stops, townAt, terrain) {
  const ids = new Set(), duplicates = new Set(), cells = new Map();
  for (const s of stops) {
    if (ids.has(s.id)) duplicates.add(s.id);
    ids.add(s.id);
    if (!s.id || !validLabel(s.name) || !Number.isFinite(s.lat) || !Number.isFinite(s.lon)) continue;
    const lat = Math.round(s.lat * 1e6), lon = Math.round(s.lon * 1e6);
    const [x,z] = xz(lon / 1e6, lat / 1e6);
    const k = cell(x) + '/' + cell(z);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push({ id:s.id, name:clean(s.name), city:s.city, lat, lon, x, z });
  }
  return (label, [,town,lat,lon]) => {
    const [x,z] = xz(lon / 1e6, lat / 1e6);
    const area = townAt(Math.round(x), Math.round(z));
    if (!area) return [];
    const [province,district,local] = area.split('|');
    if (label !== province + ' ' + district || local !== town) return [];
    const nearby = [];
    for (let i = cell(x - radius); i <= cell(x + radius); i++) {
      for (let j = cell(z - radius); j <= cell(z + radius); j++) {
        for (const stop of cells.get(i + '/' + j) || []) {
          const distance = Math.hypot(stop.x - x, stop.z - z);
          if (distance > radius || duplicates.has(stop.id) || !consistentArea(stop.city, area)) continue;
          const sx = Math.round(stop.x), sz = Math.round(stop.z);
          if (townAt(sx, sz) !== area || terrain(sx, sz).some(v => v === 13 || v === 255)) continue;
          nearby.push({ stop, distance });
        }
      }
    }
    nearby.sort((a,b) => a.distance - b.distance || a.stop.id.localeCompare(b.stop.id,'en'));
    const chosen = [];
    for (const {stop} of nearby) {
      // Collapse duplicate map pins, but keep distinct opposite platforms.
      if (chosen.some(s => Math.hypot(s.x - stop.x, s.z - stop.z) < 3)) continue;
      chosen.push(stop);
      if (chosen.length === 2) break;
    }
    return chosen.map(s => [s.name, s.lat, s.lon]);
  };
}
