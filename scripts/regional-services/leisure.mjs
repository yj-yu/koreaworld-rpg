// Join the public registers to the existing Wikidata layers offline.
// Always preserve the earlier representative pin. Addresses and operator
// details never enter search pages or the snapshot.
import { readFile } from 'node:fs/promises';
import { portalPlaces } from './portal.mjs';
import { pointGrid } from '../heritage-kr/ground.mjs';

const snapshot = new URL('../../data/places/portal-leisure.json', import.meta.url);
const ids = { museum: 15017323, park: 15012890 };
const generic = /^(?:근린|도시|문화|역사|체육|수변|어린이|소|쌈지|자연|주제)?공원$|^(?:박물관|미술관|예정|미정)$/;
const inactive = /미조성|조성예정|공사중|폐쇄|폐지|개관예정|운영중단/;

function identity(name, kind) {
  const clean = name.normalize('NFC').replace(/\s+|\([^)]*\)/g, '').toLowerCase();
  if (kind !== 'park') return clean;
  const stem = clean.replace(/(?:근린|문화|체육|수변|어린이|소)?공원$/, '');
  return stem.length >= 2 ? stem : clean;
}

export function* leisurePlaces(places, existing, areas, gates = []) {
  const entrances = pointGrid(40);
  for (const [, x, z] of gates) entrances.add(x, z, true);
  const byName = new Map();
  function remember({ kind, name, x, z }, district) {
    const key = kind + ':' + identity(name, kind);
    const group = byName.get(key) ?? [];
    // Museum pins can refer to the entrance and the far end of one
    // compound. Keep a single identically named museum per district.
    // Parks can share common names in separate neighbourhoods. Use the
    // ordinary search merge radius there and preserve distant namesakes.
    if (group.some(([a, b, id]) => kind === 'museum'
      ? id === district || Math.hypot(a - x, b - z) <= 150
      : Math.hypot(a - x, b - z) < 400)) return false;
    group.push([x, z, district]);
    byName.set(key, group);
    return true;
  }
  for (const point of existing) remember(point, areas.at(point.x, point.z));
  for (const point of places) {
    const name = point.name.replace(/\s+/g, '');
    if (generic.test(name) || inactive.test(name)) continue;
    const x = Math.round(point.x), z = Math.round(point.z);
    const district = areas.at(x, z);
    if (!district || entrances.near(x, z, 15).length) continue;
    if (!remember({ ...point, x, z }, district)) continue;
    yield point;
  }
}

export async function* leisure(groups, areas) {
  const existing = [];
  for (const kind of Object.keys(ids)) {
    for (const [name, x, z] of groups.get(kind) ?? []) existing.push({ name, x, z, kind });
  }
  const data = JSON.parse(await readFile(snapshot, 'utf8'));
  yield* leisurePlaces(portalPlaces(data, ids), existing, areas, groups.get('hamlet'));
}
