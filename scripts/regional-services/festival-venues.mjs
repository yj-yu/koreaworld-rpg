// A festival listing can identify a public venue. It does not establish
// a future event, access hours or whether a particular entrance is open.
import { readFile } from 'node:fs/promises';
import { xz } from '../lib/korea-cells.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { pointGrid } from '../heritage-kr/ground.mjs';
import { venueType } from './venues.mjs';

const snapshot = new URL('../../data/places/festival-venues.json', import.meta.url);
const base = 'https://www.data.go.kr/data/15013104/';
const fields = 'province,district,name,lat,lon,start,reference,kind';
const label = name => name.replace(/[^가-힣0-9]/g, '');

function validDate(day) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(day);
}

export function* reviewedVenues(data, groups, areas, terrain = groundAt) {
  if (data?.version !== 1 || data.title !== '전국문화축제표준데이터' ||
      data.license !== '이용허락범위 제한 없음' || data.url !== base + 'standard.do' ||
      data.terms !== base + 'fileData.do' || data.fields?.join(',') !== fields ||
      !Array.isArray(data.rows) || !data.rows.length ||
      !Number.isSafeInteger(data.inputRows) || data.inputRows < data.rows.length) {
    throw Error('Check festival venue source');
  }

  // Keep the established map pin when another register later adds a venue.
  const grid = pointGrid(350);
  for (const kind of ['park','sport','civic','attraction','museum','traditional','school','heritage','library']) {
    for (const [name,x,z] of groups.get(kind) ?? []) grid.add(x,z,label(name));
  }
  for (const row of data.rows) {
    if (!Array.isArray(row) || row.length !== 8) throw Error('Unexpected festival venue fields');
    const [province,district,name,lat,lon,start,reference,kind] = row;
    if (typeof province !== 'string' || !province || province.startsWith('서울') ||
        typeof district !== 'string' || !district || typeof name !== 'string' ||
        !/^[가-힣0-9]{4,18}$/.test(name) || !validDate(start) || !validDate(reference) ||
        !Number.isFinite(lat) || !Number.isFinite(lon) ||
        lat < 33.02 || lat > 38.68 || lon < 124.48 || lon > 131.97 ||
        !['park','sport','civic'].includes(kind) ||
        (kind === 'park' ? !name.endsWith('공원') : venueType(name) !== kind)) {
      throw Error('Invalid festival venue: ' + name);
    }
    const [x,z] = xz(lon,lat).map(Math.round);
    const id = areas.at(x,z);
    if (!id || areas.names[id] !== district || terrain(x,z).some(c => c === 13 || c === 255)) {
      throw Error('Recheck festival venue coordinates: ' + name);
    }
    if (grid.near(x,z,700).some(([distance,other]) =>
      distance < 15 || name === other || (distance <= 120 && other.length >= 4 &&
        (name.includes(other) || other.includes(name))))) continue;
    grid.add(x,z,name);
    yield { name, x, z, kind, source:'dataPortal' };
  }
}

export async function* festivalVenues(groups, areas) {
  const data = JSON.parse(await readFile(snapshot, 'utf8'));
  yield* reviewedVenues(data, groups, areas);
}
