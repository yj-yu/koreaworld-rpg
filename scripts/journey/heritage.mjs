// Join by province AND municipality. Never let a new region reassign an existing station.
// Coordinates in gov are Wikidata reference points, not boundaries. 4 km is an
// estimated arrival radius. The site itself always has its own discovery radius.
import { readFileSync } from 'node:fs';
import { readCsv } from '../heritage-kr/csv.mjs';

const read = path => JSON.parse(readFileSync(new URL('../../' + path, import.meta.url)));

// OpenStreetMap contributors (ODbL). Centres of amenity=townhall buildings,
// https://www.openstreetmap.org/way/{id}. These are travel anchors only.
export const townHalls = new Map([
  ['경남 사천시', [1058437045, 35.0036231, 128.0642394]],
  ['경북 울릉군', [1026644649, 37.4844245, 130.9057808]],
  ['강원 평창군', [472089126, 37.3707694, 128.3902035]],
]);

// Apply after the atlas station join so a new arrival circle does not steal
// stops from adjacent counties. Ulleung and Dokdo had a midpoint in the sea.
// Pyeongchang's mountain resort is 44 km away from the county seat.
export function anchorTravelCentres(cities, distance) {
  for (const c of cities) {
    const hall = townHalls.get(c.id);
    if (!hall) continue;
    const [, lat, lon] = hall;
    c.lat = lat;
    c.lon = lon;
    if (c.id === '경남 사천시') c.regions = [[lat, lon, 4]];
    else if (!c.regions.some(([a, b, r]) => distance(a, b, lat, lon) < r * 1000)) {
      c.regions.push([lat, lon, 4]);
    }
  }
}

// Dongducheon's KHS record is a collection of documents without an outdoor
// location. Use its protected trees and a named summit instead.
function dongducheon() {
  const trees = readCsv(new URL('../../data/heritage/protected-trees.csv', import.meta.url))
    .filter(t => t.province === '경기도' && t.county === '동두천시' && t.species === '은행나무');
  const spots = ['생연동', '지행동'].map(town => {
    const [tree] = trees.filter(t => t.town === town).sort((a, b) => Number(b.girth) - Number(a.girth));
    if (!tree) throw Error('Missing protected tree in ' + town);
    return ['동두천 ' + town + ' 은행나무', 'p', Number(tree.lat), Number(tree.lon)];
  });
  // OpenStreetMap contributors, ODbL, https://www.openstreetmap.org/node/5379626566
  spots.push(['동두천 소요산', 'p', 37.938516, 127.087934]);
  return spots;
}

export function addHeritageCities(out, atlas, full, distance, limit) {
  const sites = read('data/journey/heritage.json');
  const { units } = read('public/data/gov/korea-gov.json');
  const existing = new Set(out.map(c => c.id));
  const names = new Set(out.flatMap(c => c.spots.map(s => s[0])));
  const occupied = out.flatMap(c => c.spots);
  const far = (lat, lon, spot) => distance(lat, lon, spot[2], spot[3]) > 750;
  for (const unit of units) {
    const province = unit.short === '전남광주' ? '전남' : unit.short;
    const id = province + ' ' + unit.name;
    if (existing.has(id) || (!sites[id] && id !== '경기 동두천시')) continue;
    const { lat, lon } = unit;
    const name = unit.name.slice(0, -1);
    const spots = [];
    const add = (label, kind, la, lo) => {
      if (spots.length >= limit || names.has(label)) return;
      if (distance(lat, lon, la, lo) < 450 || !occupied.every(p => far(la, lo, p))) return;
      const spot = [label, kind, la, lo];
      spots.push(spot);
      occupied.push(spot);
      names.add(label);
    };
    for (const [label, area, kind, la, lo] of atlas.places) {
      if (area === id) add(label.split(',')[0].trim(), kind, la, lo);
    }
    if (id === '경기 동두천시') for (const point of dongducheon()) add(...point);
    for (const [ref, label, la, lo] of sites[id] || []) {
      if (!/^\d{13}$/.test(ref) || !Number.isFinite(la + lo)) throw Error(id + ': ' + ref);
      add(label.startsWith(name) ? label : name + ' ' + label, ref.startsWith('135') ? 'p' : 'l', la, lo);
    }
    if (!spots.length) throw Error('No reachable site for ' + id);
    const disambiguate = ['고성', '광주'].includes(name);
    out.push({ id, name: disambiguate ? province + ' ' + name : name,
      full: full[province] + ' ' + unit.name, lat, lon, regions: [[lat, lon, 4]], spots });
  }
}
