// Offline only. Facility counts from the national model are kept separate
// from the Seoul simulation and from the minimum-capacity assumptions.
import { readFileSync } from 'node:fs';
import { loadAreas } from '../../scripts/regional-services/areas.mjs';
import { xz } from '../../scripts/lib/korea-cells.mjs';
import {
  setSeoulDistricts, setSeoulDistrictBoundaries, detectSeoulDistrictStrict,
} from '../../src/districts.js';

export const kinds = [
  'police_hq', 'police', 'fire', 'hospital', 'health_center',
  'school', 'dong_office', 'gu_office', 'library',
];

const key = unit => unit.short + ' ' + unit.name;

export function jurisdiction(name) {
  if (name === '세종시') return '세종 세종특별자치시';
  const [province, city, ward, extra] = name.split(' ');
  if (!province || !city || extra || (ward && !(city.endsWith('시') && ward.endsWith('구')))) {
    throw Error('Unrecognised service district: ' + name);
  }
  // Non-autonomous wards such as 경기 수원시 장안구 belong to the city.
  // Autonomous wards such as 부산 중구 remain separate, province included.
  return province + ' ' + city;
}

export function boundaries() {
  const areas = loadAreas();
  const file = new URL('../../public/data/seoul-district-boundaries.json', import.meta.url);
  const rings = JSON.parse(readFileSync(file));
  if (Object.keys(rings).length !== 25) throw Error('Missing Seoul district boundaries');
  setSeoulDistricts(Object.keys(rings).map(name => ({ name })));
  setSeoulDistrictBoundaries(rings);
  const labels = areas.names.map(name => name && jurisdiction(name));
  return (lat, lon) => {
    const regional = labels[areas.at(...xz(lon, lat))];
    const seoul = detectSeoulDistrictStrict(lat, lon);
    // Different vintages can disagree on the capital boundary. Never resolve
    // an overlap by whichever polygon happened to be visited first.
    if (regional && seoul) return '';
    return regional || (seoul ? '서울 ' + seoul.name : '');
  };
}

// Preserve the old 40 km limit only for estimates. Island facilities within
// an identified county need not be near its administrative centre.
function nearest(anchors, lat, lon, province) {
  let best = null, distance = Infinity;
  const scale = Math.cos(lat * Math.PI / 180);
  for (const [a, b, unit] of anchors) {
    if (province && unit.short !== province) continue;
    const d = (a - lat) ** 2 + ((b - lon) * scale) ** 2;
    if (d < distance) { distance = d; best = unit; }
  }
  return Math.sqrt(distance) * 111 <= 40 ? best : null;
}

export function assignServices({ units, anchors, noPop, rows, locate = boundaries() }) {
  const index = new Map(units.map(u => [key(u), u]));
  if (index.size !== units.length) throw Error('Duplicate administrative identity');
  for (const [lat, lon, unit] of anchors) {
    if (!validPoint(lat, lon) || !unit || index.get(key(unit)) !== unit) {
      throw Error('Invalid district anchor');
    }
  }
  const excluded = new Set(noPop);
  const counts = new Map(units.map(u => [u, Object.fromEntries(kinds.map(k => [k, 0]))]));
  const stats = { located: 0, uncertain: 0, missingPopulation: 0, dropped: 0,
    moved: 0, movedMedical: 0, restored: 0 };
  for (const [kind, lat, lon] of rows) {
    if (!kinds.includes(kind) || !validPoint(lat, lon)) {
      throw Error('Invalid national facility row');
    }
    const label = locate(lat, lon);
    const previous = nearest(anchors, lat, lon);
    let destination = index.get(label);
    if (destination) {
      stats.located++;
    } else if (!label) {
      stats.uncertain++;
      destination = previous;
    } else if (excluded.has(label)) {
      // A new district may not yet have a matching population and area.
      // Use an explicit proxy in its own province, not a nearby province.
      stats.missingPopulation++;
      destination = nearest(anchors, lat, lon, label.split(' ')[0]);
    } else {
      throw Error('Unmapped administrative identity: ' + label);
    }
    if (!destination) {
      stats.dropped++;
      continue;
    }
    if (!previous) stats.restored++;
    else if (previous !== destination) {
      stats.moved++;
      if (kind === 'hospital' || kind === 'health_center') stats.movedMedical++;
    }
    counts.get(destination)[kind]++;
  }
  for (const unit of units) unit.fac = counts.get(unit);
  return stats;
}

function validPoint(lat, lon) {
  return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
}
