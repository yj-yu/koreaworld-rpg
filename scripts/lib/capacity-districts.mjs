// Offline only. One point per populated 500 m cell, before district and
// provincial scaling. A capacity row still has five quantities and no ID.
import { loadAreas } from '../regional-services/areas.mjs';
import { jurisdiction } from '../../research/seoulsim/service-districts.mjs';
import { O } from './korea-cells.mjs';

const scale = Math.cos(36.5 * Math.PI / 180);
const label = u => u.short + ' ' + u.name;

// Preserve the old 45 km limit when there is no unique polygon. Do not
// turn unlabeled coast, borders or neighbouring countries into new rows.
function estimate(units, x, z, province) {
  const lat = O.lat - z / O.kz, lon = O.lon + x / O.kx;
  let best = -1, distance = Infinity;
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (province && u.short !== province) continue;
    const d = (u.lat - lat) ** 2 + ((u.lon - lon) * scale) ** 2;
    if (d < distance) { distance = d; best = i; }
  }
  return Math.sqrt(distance) * 111 < 45 ? best : -1;
}

// Mirror the default 28 by 28 regional population window. The centre there
// is the chunk origin, not the half-chunk point used for boundary lookup.
function isolated(units, unit, tx, tz) {
  const lat = O.lat - tz * 500 / O.kz, lon = O.lon + tx * 500 / O.kx;
  const near = u => Math.abs(u.lat - lat) < .25 + 28 * .0045 && Math.abs(u.lon - lon) < .3 + 28 * .0056;
  return !near(units[unit]) && !units.some(near);
}

export function capacityDistricts(units, noPop, { areas = loadAreas(), audit, islands } = {}) {
  const index = new Map(units.map((u, i) => [label(u), i]));
  if (index.size !== units.length || units.some(u => u.short === '서울')) {
    throw Error('Expected distinct non-Seoul capacity districts');
  }
  const excluded = new Set(noPop);
  // Match the administrative short name first. The economic province
  // splits 전남광주 into two groups and cannot serve as this key.
  const targets = areas.names.map(name => {
    if (!name) return null;
    const key = jurisdiction(name);
    if (index.has(key)) return { unit: index.get(key), key };
    if (!excluded.has(key)) throw Error('Unmapped capacity district: ' + key);
    return { proxy: key.split(' ')[0], key };
  });
  if (audit) Object.assign(audit, {
    located: 0, unknown: 0, proxy: 0, dropped: 0, previous: 0,
    moved: 0, crossProvince: 0, restored: 0, isolated: 0, recoveredByDistrict: {},
  });
  return (tx, tz, cell) => {
    const x = (tx + .5) * 500, z = (tz + .5) * 500;
    const target = targets[areas.at(x, z)];
    // Keep the actual jurisdiction for the age register, including wards
    // whose housing calibration needs a neighbouring administrative centre.
    if (cell) cell.district = target?.key;
    const unit = target?.unit ?? estimate(units, x, z, target?.proxy);
    // A nearby centre alone is insufficient evidence for a remote island.
    // Leave unknown coastline and unverified points across the border out.
    if (islands && target?.unit !== undefined && isolated(units, unit, tx, tz)) {
      const gx = tx >> 5, gz = tz >> 5, key = gx + '_' + gz;
      const { short, name } = units[unit];
      const previous = islands.get(key);
      if (previous && (previous[2] !== short || previous[3] !== name)) {
        throw Error('Ambiguous isolated district for tile ' + key);
      }
      islands.set(key, [gx, gz, short, name]);
      if (audit) audit.isolated++;
    }
    if (audit) {
      const old = target ? estimate(units, x, z) : unit;
      if (old >= 0) audit.previous++;
      if (unit < 0) audit.dropped++;
      else {
        if (!target) audit.unknown++;
        else if (target.proxy) audit.proxy++;
        else audit.located++;
        if (old < 0) {
          audit.restored++;
          const name = label(units[unit]);
          const counts = audit.recoveredByDistrict;
          counts[name] = (counts[name] || 0) + 1;
        } else if (old !== unit) {
          audit.moved++;
          if (units[old].prov !== units[unit].prov) audit.crossProvince++;
        }
      }
    }
    return unit;
  };
}
