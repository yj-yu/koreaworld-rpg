import { readFileSync } from 'node:fs';
import { xz } from './korea-cells.mjs';

const source = new URL('../../data/places/koies-schools.json', import.meta.url);
const key = (x, z) => x + ',' + z;
const coordinates = row => [row.gx * 32 + (row.sl & 31), row.gz * 32 + (row.sl >> 5)];

// Use presence only. Branch names and multiple school levels can describe
// the same site. The directory does not give measured capacity or enrolment.
export function schoolCells(data = JSON.parse(readFileSync(source))) {
  if (data?.fields?.join(',') !== 'name,lat,lon' || !Array.isArray(data.rows) || !data.rows.length) {
    throw Error('Expected KOIES school positions');
  }
  const cells = new Set();
  for (const [name, lat, lon] of data.rows) {
    if (!name || !Number.isFinite(lat) || !Number.isFinite(lon) ||
        lat < 32 || lat > 39 || lon < 124 || lon > 132) throw Error('Invalid KOIES position: ' + name);
    const [x, z] = xz(lon, lat);
    cells.add(key(Math.floor(x / 500), Math.floor(z / 500)));
  }
  return cells;
}

// Balance the already rounded, bounded student column only. The public
// building proxy also covers universities and schools outside the directory.
// Keep at least half of it in each donor, including a sole remaining place.
// Limit the shift to 2.5 km (student gravity decay scale). This is a spatial
// weight adjustment, not a path, attendance boundary or school assignment.
const radius = 5;
const offsets = [];
for (let z = -radius; z <= radius; z++) for (let x = -radius; x <= radius; x++) {
  const d = x * x + z * z;
  if (d && d <= radius * radius) offsets.push({ x, z, d });
}
offsets.sort((a, b) => a.d - b.d || a.z - b.z || a.x - b.x);

export function calibrateSchools(rows, cells = schoolCells()) {
  const targets = new Map(), districts = new Map();
  const stats = { cells: cells.size, matched: 0, missingBefore: 0, missingAfter: 0,
    total: 0, atSchoolBefore: 0, atSchoolAfter: 0, donors: 0, receivers: 0, shifted: 0,
    districts: 0, changedDistricts: 0, maxDistrictDrift: 0 };
  const donors = [];
  for (const row of rows) {
    const [x, z] = coordinates(row), id = key(x, z);
    if (!Number.isInteger(row.stu) || row.stu < 0 || row.stu > 65535) throw Error('Invalid school capacity');
    stats.total += row.stu;
    if (row.district) {
      if (!districts.has(row.district)) districts.set(row.district, { before: 0, after: 0, changed: false });
      districts.get(row.district).before += row.stu;
    }
    if (cells.has(id)) {
      stats.matched++;
      stats.atSchoolBefore += row.stu;
      if (!row.stu) stats.missingBefore++;
      targets.set(id, { row, before: row.stu });
    } else if (row.district && row.stu >= 2) donors.push({ x, z, row });
  }

  // Match nearer pairs first. A fixed order makes competing claims stable
  // across macro tile traversal orders. Never import from an uncertain cell.
  donors.sort((a, b) => a.z - b.z || a.x - b.x);
  for (const donor of donors) {
    const { row, x, z } = donor;
    const budget = Math.floor(row.stu / 2);
    let remaining = budget;
    for (const shift of offsets) {
      const site = targets.get(key(x + shift.x, z + shift.z));
      if (!site || site.row.district !== row.district) continue;
      // A single coordinate cannot justify an arbitrarily large campus.
      // The cap applies to additional weight, even for collocated schools.
      const amount = Math.min(remaining, 750 - (site.row.stu - site.before), 65535 - site.row.stu);
      if (amount <= 0) continue;
      site.row.stu += amount;
      remaining -= amount;
      if (!remaining) break;
    }
    if (remaining === budget) continue;
    row.stu -= budget - remaining;
    stats.donors++;
    stats.shifted += budget - remaining;
    districts.get(row.district).changed = true;
  }
  for (const { row, before } of targets.values()) {
    if (row.stu > before) stats.receivers++;
    if (!row.stu) stats.missingAfter++;
    stats.atSchoolAfter += row.stu;
  }
  for (const row of rows) if (row.district) districts.get(row.district).after += row.stu;
  for (const { before, after, changed } of districts.values()) {
    stats.districts++;
    if (changed) stats.changedDistricts++;
    stats.maxDistrictDrift = Math.max(stats.maxDistrictDrift, Math.abs(before - after));
  }
  if (stats.maxDistrictDrift || stats.atSchoolAfter - stats.atSchoolBefore !== stats.shifted) {
    throw Error('School capacity conservation failed');
  }
  return stats;
}
