import { readFile } from 'node:fs/promises';
import { xz } from '../lib/korea-cells.mjs';

const snapshot = new URL('../../data/places/koies-schools.json', import.meta.url);

// The education office code excludes Seoul during import. Geographic envelopes
// would discard schools on Baengnyeong Island and near the northern border.
export function* schoolPlaces(rows) {
  const seen = new Set();
  for (const [label, lat, lon] of rows) {
    if (typeof label !== 'string' || !label.trim() || /[<>\p{Cc}\p{Cf}]/u.test(label) ||
        !Number.isFinite(lat) || !Number.isFinite(lon) ||
        lat < 33.02 || lat > 38.68 || lon < 124.48 || lon > 131.97) {
      throw new Error('Invalid KOIES school name or coordinates');
    }
    const name = label.normalize('NFC').trim().replace(/\s+/g, ' ');
    const [x, z] = xz(lon, lat);
    // A single campus can have multiple IDs for its grade bands. Distinct
    // school names at one address and homonyms in other towns both matter.
    const key = JSON.stringify([name, lat, lon]);
    if (seen.has(key)) continue;
    seen.add(key);
    yield { name, x, z, kind: 'school', source: 'koies' };
  }
}

export async function* schools() {
  const data = JSON.parse(await readFile(snapshot, 'utf8'));
  if (data.url !== 'https://www.data.go.kr/data/15159184/fileData.do' ||
      data.license !== '이용허락범위 제한 없음' ||
      data.fields?.join(',') !== 'name,lat,lon' || !data.rows?.length) {
    throw new Error('Unexpected KOIES school snapshot or license');
  }
  yield* schoolPlaces(data.rows);
}
