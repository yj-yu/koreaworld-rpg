// Add estimates only after the legacy town layout has been fixed. Previously a
// rental yard needed a matching bus stop. The official register has coordinates,
// but reports neither free ground nor a road-facing direction for a game prop.
import { readFileSync } from 'node:fs';
import { createPlaces, encodeTowns } from '../../../public/countryside/town/places.js';
import { xz } from '../korea-cells.mjs';
import { find } from './town-places.mjs';
import { travelClearance } from './town-signs.mjs';

const file = new URL('../../../data/places/official-machinery.json', import.meta.url);
const source = 'https://www.data.go.kr/data/15017325/';
const day = 86400000;

function stamp(text) {
  const time = Date.parse(text);
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== text)
    throw Error('Invalid machinery reference date');
  return time;
}

export function anchors(data = JSON.parse(readFileSync(file))) {
  if (data.version !== 1 || data.title !== '전국농기계임대정보표준데이터' ||
      data.url !== source + 'standard.do' || data.terms !== source + 'fileData.do' ||
      data.license !== '이용허락범위 제한 없음' || !Array.isArray(data.rows) ||
      !Number.isSafeInteger(data.inputRows) || data.inputRows < data.rows.length ||
      data.fields?.join() !== 'lat,lon,referenceDate,province,district') {
    throw Error('Unexpected machinery source');
  }
  const asOf = stamp(data.asOf);
  return data.rows.map(row => {
    const [lat, lon, date, province, district] = row;
    const age = (asOf - stamp(date)) / day;
    if (row.length !== 5 || age < 0 || age > 365 ||
        !Number.isFinite(lat) || !Number.isFinite(lon) ||
        lat < 33 || lat > 38.9 || lon < 124 || lon > 132 ||
        !/^[가-힣]{2}$/.test(province) || !/^[가-힣]{1,8}[시군구]$/.test(district))
      throw Error('Invalid or stale machinery point');
    const [x, z] = xz(lon, lat);
    return { x, z, age, province, district };
  }).sort((a, b) => a.age - b.age || b.z - a.z || a.x - b.x);
}

const close = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < 1000;

export function additionalYards(packed, registry, locate, candidates = anchors(), place = find) {
  const old = createPlaces(packed, 32);
  const occupied = new Set();
  for (const row of packed) {
    const [, x, z] = row;
    for (const p of createPlaces([row]).near(x, z, 600)) {
      if (p.role === 'rental') occupied.add(locate(p.x, p.z));
    }
  }

  // Never move a previous prop or turn similarly named yards into duplicate
  // search results. Resolve the most recent anchor first, with a stable tie break.
  const added = [];
  const clear = travelClearance();
  for (const a of candidates) {
    const name = locate(a.x, a.z);
    if (!name || !registry.has(name) || occupied.has(name)) continue;
    const [province, district, town] = name.split('|');
    if (province === '서울' || province !== a.province || district.split(' ')[0] !== a.district ||
        !/[읍면]$/.test(town) || Math.hypot(a.x, a.z) <= 13100) continue;

    const taken = old.near(a.x, a.z, 1100);
    if (taken.some(p => p.role === 'rental' && close(a, p)) ||
        added.some(y => close(a, y.places[0]))) continue;
    const p = place(a, 'rental', taken);
    if (!p || Math.hypot(p.x - a.x, p.z - a.z) >= 100 || locate(p.x, p.z) !== name ||
        taken.some(q => q.role === 'rental' && close(p, q)) ||
        added.some(y => close(p, y.places[0]))) continue;
    if (!clear(p)) continue;
    added.push({ name, origin: 'machinery', places: [p] });
    occupied.add(name);
  }
  return added;
}

export function withMachinery(towns, registry, locate) {
  return towns.concat(additionalYards(encodeTowns(towns), registry, locate));
}
