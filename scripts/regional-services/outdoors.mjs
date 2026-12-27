import { readFile } from 'node:fs/promises';
import { xz } from '../lib/korea-cells.mjs';

const records = {
  fishery: [15021144, '전국낚시터정보표준데이터', 'fishing'],
  restroom: [15012892, '전국공중화장실표준데이터', 'restrooms']
};

function validDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return false;
  const day = new Date(value);
  return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === value;
}

// Preserve only the map point and category. A historical listing cannot
// establish availability, accessibility or current permission to fish.
export function* outdoorRows(kind, data) {
  if (!Object.hasOwn(records, kind)) throw Error('Unknown outdoor dataset');
  const [id, title] = records[kind];
  if (data?.version !== 1 || data.title !== title || data.license !== '이용허락범위 제한 없음' ||
      data.url !== 'https://www.data.go.kr/data/' + id + '/standard.do' ||
      data.terms !== 'https://www.data.go.kr/catalog/' + id + '/standard.json' ||
      !Array.isArray(data.dates) || data.dates.length !== 2 ||
      !data.dates.every(validDay) || data.dates[0] > data.dates[1] ||
      !Array.isArray(data.fields) || data.fields.join(',') !== 'name,lat,lon' ||
      !Array.isArray(data.rows) || !data.rows.length ||
      !Number.isSafeInteger(data.inputRows) || data.inputRows < data.rows.length) {
    throw Error('Check source metadata for ' + kind);
  }
  const seen = new Set();
  for (const point of data.rows) {
    if (!Array.isArray(point) || point.length !== 3) throw Error('Unexpected outdoor fields');
    const [name, lat, lon] = point;
    if (typeof name !== 'string' || !/[가-힣]/.test(name) || name.length > 100 ||
        /[<>\p{Cc}\p{Cf}]|(?:\d[\s-]*){9}/u.test(name) ||
        !Number.isFinite(lat) || !Number.isFinite(lon) ||
        lat < 33.02 || lat > 38.68 || lon < 124.48 || lon > 131.97) {
      throw Error('Check location in ' + kind);
    }
    const [x, z] = xz(lon, lat);
    const key = JSON.stringify([name.replaceAll(' ', ''), Math.round(x), Math.round(z)]);
    if (seen.has(key)) continue;
    seen.add(key);
    yield { name, x, z, kind, source: 'dataPortal' };
  }
}

export async function* outdoors() {
  for (const [kind, [, , file]] of Object.entries(records)) {
    const path = new URL('../../data/places/regional-' + file + '.json', import.meta.url);
    yield* outdoorRows(kind, JSON.parse(await readFile(path, 'utf8')));
  }
}
