// Offline supplement to the FUEL tile set. The source is a historical
// survey point, not a stall coordinate or evidence of current operation.
import { readFileSync } from 'node:fs';
import { readGrounds } from './grounds/source.mjs';
import { xz, korea, seoulChunk } from './korea-cells.mjs';
import { boundaryTowns } from './country/town-boundaries.mjs';
import { builtOn } from './country/ground.mjs';
import { evParkingCheck } from './ev-parking.mjs';
import { classAt, SEA } from './beaches/cover.mjs';

const snapshot = new URL('../../data/places/ev-standard.json', import.meta.url);
const SURVEY = 16; // additional source flag on EV rows, size and car bits unchanged

export function preservedRows(bytes) {
  const n = bytes.readUInt32LE(8);
  if (bytes.readUInt32LE(0) !== 0x4c455546 || bytes.readUInt16LE(4) !== 1 ||
      12 + n * 11 !== bytes.length) throw Error('Invalid FUEL release');
  const rows = [];
  for (let i = 12; i < bytes.length; i += 11) {
    const kind = bytes[i + 10];
    if (kind & SURVEY) {
      if (![24, 25].includes(kind)) throw Error('Unknown EV marker');
      continue;
    }
    rows.push([bytes.readInt32LE(i), bytes.readInt32LE(i + 4), bytes[i + 8], bytes[i + 9], kind]);
  }
  return rows;
}

function dry(x, z) {
  const code = classAt(x, z);
  return code >= 0 && code !== SEA && code !== 13 && code !== 255;
}

// The game has another Overture charger layer. Reserve a buffer around
// each original point including those for which only the outline is known.
function mappedChargers(grid) {
  const nearby = grid(100);
  for (const { kind, points } of readGrounds('points').items) {
    if (kind !== 'charging_station') continue;
    for (const [x, z] of points) nearby.add(x, z);
  }
  return nearby;
}

export async function addSurvey(rows, { old, nearestRoad, site, mkGrid, fits }) {
  const clearOfVehicles = evParkingCheck();
  const sources = JSON.parse(readFileSync(snapshot));
  const locate = boundaryTowns(), existing = mappedChargers(mkGrid);
  const supplemental = mkGrid(100), districts = new Set(), years = new Map();
  for (const [x, z] of old) existing.add(x, z);
  for (const [x, z] of rows) existing.add(x / 10, z / 10);
  let counties = 0, total = 0, large = 0;
  const busy = (x, z) => existing.near(x, z, 85) || supplemental.near(x, z, 120);
  // Rural districts and their surrounding towns take priority over cities.
  const candidates = [];
  for (const [lon, lat, province, year, capacity] of sources.rows) {
    if (!korea(lon, lat)) continue;
    const [x, z] = xz(lon, lat);
    if (seoulChunk(Math.floor(x / 500), Math.floor(z / 500)) || busy(x, z)) continue;
    const town = locate(x, z);
    if (!town?.startsWith(province + '|')) continue;
    const [, district, ward] = town.split('|');
    candidates.push({ x, z, town, district, year, capacity, rural: /[읍면]$/.test(ward) });
  }
  candidates.sort((a, b) => b.rural - a.rural || b.year - a.year || b.capacity - a.capacity);
  for (const { x, z, town, district, year, capacity } of candidates) {
    if (busy(x, z) || builtOn(x, z, 1) || !dry(x, z)) continue;
    const road = nearestRoad(x, z, 40);
    if (!road || road[4] < 2) continue;
    const sizes = [[3, 3.5, 8]];
    if (capacity >= 4) sizes.unshift([5.5, 3.75, 9]);
    let spot;
    placement: for (const size of sizes) {
      for (const shift of [0, 4, -4, 8, -8, 12, -12]) {
        const candidate = site(x, z, road, [size], 2, [shift], 14);
        if (candidate && clearOfVehicles(candidate.cx, candidate.cz, Math.hypot(size[0], size[1]) + 0.1)) {
          spot = candidate;
          break placement;
        }
      }
    }
    if (!spot) continue;
    const px = Math.round(spot.cx * 10), pz = Math.round(spot.cz * 10);
    const a = px / 10, b = pz / 10;
    if (Math.hypot(a - x, b - z) > 40 || busy(a, b) || locate(a, b) !== town) continue;
    if (![-7, 0, 7].every(i => [-7, 0, 7].every(j => dry(a + i, b + j)))) continue;
    if (!await fits(a, b, spot.yaw, spot.v)) continue;
    // A free charging bay, no extra vehicle instances or shader variants.
    rows.push([px, pz, spot.yaw, 0, spot.v | SURVEY]);
    supplemental.add(x, z);
    supplemental.add(a, b);
    districts.add(town.split('|').slice(0, 2).join(' '));
    years.set(year, (years.get(year) ?? 0) + 1);
    total++;
    if (district.endsWith('군')) counties++;
    if (spot.v & 1) large++;
  }
  return { total, counties, large, districts: districts.size, years: Object.fromEntries(years) };
}
