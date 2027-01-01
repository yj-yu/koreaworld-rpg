// The published reference point can be the centre of a district. Do not
// treat it as a trail entrance, a ticket gate or an operating facility.
import { readFile } from 'node:fs/promises';
import { xz } from '../lib/korea-cells.mjs';
import { nature } from './nature.mjs';
import { culture } from './culture.mjs';
import { portal } from './portal.mjs';

const snapshot = new URL('../../data/places/portal-attractions.json', import.meta.url);
const base = 'https://www.data.go.kr/data/15021141/';
const key = name => name.normalize('NFC').toLowerCase().replace(/\([^)]*\)|[\s.,-]/g, '').replace(/관광지$/, '');

// Prefer an existing specific destination to an identically named
// designation. Avoid merging homonyms across towns or unrelated neighbours.
export function addUnique() {
  const sites = new Map();
  return ({ name, x, z }) => {
    const id = key(name);
    if (!id) return false;
    const entries = sites.get(id) ?? [];
    if (entries.some(([a, b]) => Math.hypot(a - x, b - z) <= 150)) return false;
    entries.push([x, z]);
    sites.set(id, entries);
    return true;
  };
}

export function* attractionRows(data, accept = addUnique()) {
  if (data?.url !== base + 'standard.do' || data.terms !== base + 'fileData.do' ||
      data.title !== '전국관광지정보표준데이터' || data.license !== '이용허락범위 제한 없음' ||
      !Array.isArray(data.rows) || !data.rows.length || data.rows.length > data.inputRows) {
    throw Error('Unexpected tourism extract');
  }
  for (const row of data.rows) {
    const [name, lat, lon] = row;
    if (row.length !== 3 || typeof name !== 'string' || !/[가-힣]/.test(name) ||
        name.length > 80 || /[<>\p{Cc}\p{Cf}]/u.test(name) ||
        !Number.isFinite(lat) || !Number.isFinite(lon) ||
        lat < 33.02 || lat > 38.68 || lon < 124.48 || lon > 131.97) {
      throw Error('Invalid tourism destination');
    }
    const [x, z] = xz(lon, lat);
    const item = { name, x, z, kind: 'attraction', source: 'dataPortal' };
    if (accept(item)) yield item;
  }
}

export async function* attractions() {
  const accept = addUnique();
  for (const provider of [nature, culture, portal]) {
    for await (const item of provider()) accept(item);
  }
  yield* attractionRows(JSON.parse(await readFile(snapshot, 'utf8')), accept);
}
