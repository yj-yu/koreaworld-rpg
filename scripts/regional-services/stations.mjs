import { readFile } from 'node:fs/promises';

const root = new URL('../../public/', import.meta.url);
const read = async path => JSON.parse(await readFile(new URL(path, root), 'utf8'));

// Use only the Korail timetable points and labels (korean-train-stats,
// CC BY 4.0). Buildings, neighbour indexes and track geometry are not
// part of this index. A missing rendered station house is not a closure.
export function* stationPlaces(data, chunks) {
  if (!Array.isArray(data?.s) || !data.s.length ||
      !data.src?.includes('Korail timetable via korean-train-stats (CC BY 4.0)')) {
    throw Error('Unknown regional station table or attribution');
  }
  if (!chunks || typeof chunks !== 'object' || !Object.keys(chunks).length) {
    throw Error('Missing Seoul station exclusion cells');
  }
  const seen = new Set();
  for (const [label, , x, z] of data.s) {
    if (typeof label !== 'string' || !/[가-힣]/.test(label) || /[<>\p{Cc}\p{Cf}]/u.test(label) ||
        !Number.isSafeInteger(x) || !Number.isSafeInteger(z) ||
        x < -220000 || x > 441000 || z < -124000 || z > 505000) {
      throw Error('Invalid regional station');
    }
    // Same 500 m world grid as bake-small-stations.mjs. A bounding box
    // would also remove stations just outside the Seoul tile footprint.
    const cell = Math.floor(x / 500) + ',' + Math.floor(z / 500);
    if (Object.hasOwn(chunks, cell)) continue;
    const name = label.normalize('NFC').trim().replace(/\s+/g, ' ').replace(/역?$/, '역');
    const key = JSON.stringify([name, x, z]);
    if (seen.has(key)) continue;
    seen.add(key);
    yield { name, x, z, kind: 'rail', source: 'korail' };
  }
}

export async function* stations() {
  const [data, manifest] = await Promise.all([read('data/small-stations.json'), read('chunks/manifest.json')]);
  yield* stationPlaces(data, manifest.chunks);
}
