import { classify } from '../heritage-kr/classify.mjs';
import { readCsv } from '../heritage-kr/csv.mjs';
import { readFileSync } from 'node:fs';

const provinces = new Map([
  ['강원특별자치도', '강원'], ['경기도', '경기'],
  ['경상남도', '경남'], ['경상북도', '경북'],
  ['전북특별자치도', '전북'], ['전남광주통합특별시', '전남'],
  ['충청북도', '충북'], ['충청남도', '충남'],
]);

// The P625 snapshot for Sacheon is in Gunbuk-myeon, Haman. Approximate
// City Hall by the midpoint of the two 사천시청 stops, 01323 and 01324,
// public/korea/bs_5_17.json (OSM via Overture, ODbL). Keep the three
// verified sites in the original order so a centre fix does not reset stamps.
const sacheon = {
  id: '경남 사천시',
  centre: [35.00404, 128.06037],
  sites: ['사천 구계서원', '사천읍성', '사천우천리도요지'],
};

// Only municipalities without a stamp book. Adding required stamps to an
// existing book would turn completed visits back into unfinished journeys.
export function missingCities(rows, existing, cities, full) {
  const result = new Map();
  for (const [county, province, type, , , , point] of rows) {
    const sido = provinces.get(province);
    if (!sido || !['시', '군'].includes(type) || !point) continue;
    const id = sido + ' ' + county;
    if (existing.has(id)) continue;
    const [lat, lon] = id === sacheon.id ? sacheon.centre : point;
    if (!inBounds(lat, lon)) continue;
    // Use the same district circles as the atlas where available. The
    // fallback is a neighbourhood around P625, not a municipal boundary.
    const regions = cities.get(id)?.regions ?? [[lat, lon, 8]];
    const [a, b] = regions[0];
    result.set(id, {
      id, name: county === '고성군' || county === '광주시' ? id : county === '예산군' ? county : county.slice(0, -1), full: full[sido] + ' ' + county,
      lat: a, lon: b, regions, spots: [],
    });
  }
  return result;
}

const inBounds = (lat, lon) => lat > 33.02 && lat < 38.68 && lon > 124.48 && lon < 131.97;
const priority = ['국보', '사적', '명승', '보물', '천연기념물', '국가민속문화유산', '국가등록문화유산'];

// Never assign a site by the nearest city centre. In particular, both
// Gangwon and Gyeongnam have a Goseong-gun, and islands can lie far offshore.
export function candidates(register, missing, distance) {
  const groups = new Map();
  for (const r of register) {
    const province = r.province === '전남광주' ? '전남' : r.province;
    const id = province + ' ' + r.county.split(' ')[0];
    const city = missing.get(id);
    if (!city) continue;
    const lat = +r.lat, lon = +r.lon;
    if (!inBounds(lat, lon)) continue;
    const form = classify(r.name, r.class);
    if (!form || /[\u00b7\u2013\u2014]|[<>]|삽살개|필적|일괄|소장|출토|소재지/.test(r.name)) continue;
    const name = r.name.trim();
    if (!name || name.length > 32) continue;
    const d = distance(city.lat, city.lon, lat, lon);
    if (d > 35000) continue;
    const rank = priority.indexOf(r.class);
    const site = {
      name, lat, lon, form: form.kind, d,
      rank: rank < 0 ? priority.length : rank,
      local: city.regions.some(([a, b, radius]) => distance(a, b, lat, lon) < radius * 1000),
    };
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(site);
  }
  return groups;
}

export function fillBooks(missing, groups, atlasPlaces, taken, distance, round) {
  const names = new Set(taken.map(s => s[0]));
  const result = [];
  for (const city of missing.values()) {
    const forms = new Set();
    const add = (name, kind, lat, lon, form) => {
      if (names.has(name) || !inBounds(lat, lon)) return;
      if (taken.some(([, , a, b]) => distance(lat, lon, a, b) < 850)) return;
      const spot = [name, kind, round(lat), round(lon)];
      if (form) {
        forms.add(form);
      }
      city.spots.push(spot);
      taken.push(spot);
      names.add(name);
    };
    for (const [name, sub, kind, lat, lon] of atlasPlaces) {
      if (sub === city.id) add(name, kind, lat, lon);
    }
    const pool = groups.get(city.id) ?? [];
    if (city.id === sacheon.id) {
      for (const name of sacheon.sites) {
        const site = pool.find(s => s.name === name);
        if (site) add(site.name, 'l', site.lat, site.lon, site.form);
      }
    }
    // Prefer diverse stops reachable on the same short tour, with national
    // designations first. Keep outlying sites eligible for sparse counties.
    const score = s => (s.local ? 0 : 40) + (forms.has(s.form) ? 12 : 0) + s.rank + s.d / 2000;
    while (pool.length && city.spots.length < 3) {
      pool.sort((a, b) => score(a) - score(b) || a.d - b.d || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
      const s = pool.shift();
      add(s.name, 'l', s.lat, s.lon, s.form);
    }
    if (city.spots.length) result.push(city);
  }
  return result;
}

export function countyBooks(root, out, cities, full, atlas, distance, round) {
  const gov = JSON.parse(readFileSync(new URL('data/gov/korea-sigungu-2025.json', root)));
  const register = readCsv(new URL('data/heritage/khs-sites.csv', root));
  const missing = missingCities(gov.rows, new Set(out.map(c => c.id)), cities, full);
  const groups = candidates(register, missing, distance);
  // Dongducheon has only a document collection in the heritage register.
  // Use living, registered landmarks where no outdoor monument qualifies.
  const trees = readCsv(new URL('data/heritage/protected-trees.csv', root));
  for (const tree of trees) {
    const id = provinces.get(tree.province) + ' ' + tree.county;
    const city = missing.get(id);
    if (!city || !tree.town || !tree.species || (groups.has(id) && groups.get(id)[0].form !== 'protected')) continue;
    const lat = +tree.lat, lon = +tree.lon;
    if (!inBounds(lat, lon)) continue;
    const d = distance(city.lat, city.lon, lat, lon);
    if (d > 8000) continue;
    const name = city.name + ' ' + tree.town + ' ' + tree.species + ' 보호수';
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push({ name, lat, lon, d, local: true, rank: 0, form: 'protected' });
  }
  return fillBooks(missing, groups, atlas.places, out.flatMap(c => c.spots), distance, round);
}
