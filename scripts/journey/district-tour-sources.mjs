// Cross-reference exact province + municipality identifiers. An attraction in
// the next county never becomes eligible just because it is closer to this centre.
import { readFileSync } from 'node:fs';
import { CITY_DATA } from '../../public/journey/city-data.js';
import { PHOTO_DATA, regionalPhotoRows } from '../../public/journey/photo-data.js';
import { FOOD_DATA } from '../../public/journey/food-data.js';
import { VIEW_DATA } from '../../public/journey/view-data.js';
import { VIEW_TOP } from '../../public/journey/view-top.js';
import { buildTours, TOUR_KM } from '../../public/journey/tour-core.js';
import { treeProvinces } from '../../public/journey/tree-directory-core.js';
import { provinces } from '../../public/journey/heritage-directory-core.js';
import { toWorld } from '../heritage-kr/ground.mjs';
import { fallbackSites } from './district-tour-fallbacks.mjs';

const json = url => JSON.parse(readFileSync(url));
const cityData = { cities: CITY_DATA.cities, photo: PHOTO_DATA.cities, food: FOOD_DATA.cities,
  views: VIEW_DATA.views, tops: VIEW_TOP };
export const original = new Set(buildTours(cityData, toWorld).map(t => t.id));
export const cities = CITY_DATA.cities.filter(c => c.id.includes(' ') && !original.has(c.id));

export function point(lat, lon) {
  const [x, z] = toWorld(lat, lon);
  return { lat, lon, x, z };
}

export const metres = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function earth(a, b) {
  return 111000 * Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos(a.lat * Math.PI / 180));
}

// Avoid private dwellings, individual grave sites and restricted ridges. Heritage
// and tree directories already filter mobile, offshore or ambiguous records.
const sensitive = /고택|생가|종택|가옥|주택|고가$|묘소|묘역|선생묘|개인|통제|군사|민통|서식|보호구역|비무장|천연보호|용아장성/;

export function candidates(reject) {
  const districts = new Map(cities.map(c => [c.id, { center: point(c.lat, c.lon),
    anchors: c.regions.map(([lat, lon]) => point(lat, lon)), sites: [] }]));
  function add(city, name, kind, lat, lon, source) {
    const district = districts.get(city);
    if (!district) return;
    const site = { ...point(lat, lon), city, name, kind, source };
    if (!name || sensitive.test(name)) return reject(site, 'restricted');
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return reject(site, 'coordinates');
    site.d = metres(district.center, site);
    if (Math.max(site.d, earth(district.center, site)) > TOUR_KM * 1000) return reject(site, 'radius');
    // The Amtaedo stele is also a discovery landmark. Keep its verified
    // heritage category when duplicate coordinates collapse to one stop.
    if (source === 'heritage' && city === '전남 신안군' && name === '신안 암태도 송곡리매향비') {
      const match = district.sites.find(s => s.source === 'discovery' && s.name === name && metres(s, site) < 10);
      if (match) match.kind = kind;
    }
    district.sites.push(site);
  }

  for (const c of cities) {
    for (const [name, kind, lat, lon] of c.spots) {
      if (kind === 'l' || kind === 'p') add(c.id, name, kind, lat, lon, 'discovery');
    }
  }
  for (const [city, , name, , lat, lon] of regionalPhotoRows()) add(city, name, 'p', lat, lon, 'album');
  for (const [name, , lat, lon, city] of VIEW_DATA.views) {
    const top = VIEW_TOP[name];
    if (top !== null) add(city, name, 'p', top?.[0] ?? lat, top?.[1] ?? lon, 'view');
  }
  const directory = json(new URL('../../public/data/market-directory.json', import.meta.url));
  for (const [name, city, , lat, lon] of directory.rows) add(city, name, 'f', lat, lon, 'market');
  for (const [province, , url] of provinces) {
    const data = json(url);
    if (data.province !== province || data.v !== 1) throw Error('Heritage schema: ' + url);
    for (const [, county, name, type, lat, lon] of data.rows) {
      const id = province + ' ' + county;
      // A registered fortress is a heritage stop, even when the discovery
      // catalogue groups it with generic landmarks.
      if (type === 'fort') {
        const spot = districts.get(id)?.sites.find(s => s.source === 'discovery' &&
          s.name === name && metres(s, point(lat, lon)) < 10);
        if (spot) spot.kind = 'h';
      }
      if (type !== 'tomb') add(id, name, 'h', lat, lon, 'heritage');
    }
  }
  for (const [province, , url] of treeProvinces) {
    const data = json(url);
    if (data.province !== province || data.v !== 1) throw Error('Tree schema: ' + url);
    for (const [county, village, species, , , , , lat, lon] of data.rows) {
      add(province + ' ' + county, [county, village, species].join(' '), 'tree', lat, lon, 'tree');
    }
  }
  fallbackSites(add);
  return districts;
}
