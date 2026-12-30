// National standard datasets via data.go.kr. The compact extract contains
// site labels and representative coordinates only. Never fetch it at boot.
import { readFile } from 'node:fs/promises';
import { xz } from '../lib/korea-cells.mjs';

const snapshot = new URL('../../data/places/portal-regions.json', import.meta.url);
const defaultIds = {
  library: 15013109,
  village: 15013113,
  forest: 15013111,
  touristinfo: 15013112,
  traditional: 15012894,
};

function checkSource(group, id) {
  const root = 'https://www.data.go.kr/data/' + id;
  if (!group || group.url !== root + '/standard.do' || group.terms !== root + '/fileData.do' ||
      group.license !== '이용허락범위 제한 없음' || typeof group.title !== 'string' ||
      !Array.isArray(group.dates) || group.dates.length !== 2 ||
      !group.dates.every(d => /^\d{4}-\d\d-\d\d$/.test(d)) || group.dates[0] > group.dates[1] ||
      !Array.isArray(group.rows) || !group.rows.length ||
      !Number.isInteger(group.inputRows) || group.inputRows < group.rows.length) {
    throw new Error('Invalid portal provenance for ' + id);
  }
}

export function* portalPlaces(data, ids = defaultIds) {
  if (data?.version !== 1 || data.fields?.join(',') !== 'name,lat,lon' ||
      !data.groups || Object.keys(data.groups).length !== Object.keys(ids).length) {
    throw new Error('Unknown portal snapshot schema');
  }
  for (const [kind, id] of Object.entries(ids)) {
    const group = data.groups[kind];
    checkSource(group, id);
    const seen = new Set();
    for (const row of group.rows) {
      if (!Array.isArray(row) || row.length !== 3) throw new Error('Unexpected portal field');
      const [name, lat, lon] = row;
      if (typeof name !== 'string' || !/[가-힣]/.test(name) || name.length > 80 ||
          /[<>\p{Cc}\p{Cf}]|(?:\d[\s-]*){9}/u.test(name) ||
          !Number.isFinite(lat) || !Number.isFinite(lon) ||
          lat < 33.02 || lat > 38.68 || lon < 124.48 || lon > 131.97) {
        throw new Error('Invalid portal location in ' + kind);
      }
      const [x, z] = xz(lon, lat);
      const key = JSON.stringify([name.replaceAll(' ', ''), Math.round(x), Math.round(z)]);
      if (seen.has(key)) throw new Error('Duplicate portal location in ' + kind);
      seen.add(key);
      yield { name, x, z, kind, source: 'dataPortal' };
    }
  }
}

export async function* portal() {
  yield* portalPlaces(JSON.parse(await readFile(snapshot, 'utf8')));
}
