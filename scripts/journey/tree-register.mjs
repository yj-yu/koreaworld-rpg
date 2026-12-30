// Offline join of the 2025 KFS protected tree CSV with the already shipped tree tiles.
// See data/heritage/README.md for the register and the public POI coordinate join.
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { readCsv } from '../heritage-kr/csv.mjs';
import { pointGrid, toWorld } from '../heritage-kr/ground.mjs';
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { CITY_DATA } from '../../public/journey/city-data.js';

export const regions = new Map([
  ['경기도', '경기'], ['강원특별자치도', '강원'], ['충청북도', '충북'], ['충청남도', '충남'],
  ['전북특별자치도', '전북'], ['전라남도', '전남'], ['경상북도', '경북'], ['경상남도', '경남'], ['제주특별자치도', '제주'],
]);

// Use three common recorded roles. Exclude rare specimens, groups,
// species without English labels, unknown units and implausible measures.
const species = new Set('느티나무 소나무 팽나무 은행나무 왕버들 회화나무 향나무 곰솔 동백나무 버드나무 느릅나무 상수리나무 배롱나무 이팝나무 녹나무 감나무 모과나무 후박나무'.split(' '));
const uses = new Set(['당산목', '정자목', '풍치목']);
const centres = new Map(CITY_DATA.cities.map(c => [c.id, c.regions.map(([lat, lon]) => toWorld(lat, lon))]));
const source = name => new URL('../../' + name, import.meta.url);
const json = name => JSON.parse(readFileSync(source('public/data/heritage-kr/' + name + '.json')));

export function checkRegisterRow(r) {
  const province = regions.get(r.province);
  if (!province) return 'outside';
  if (!species.has(r.species) || !uses.has(r.use) || Number(r.count) !== 1) return 'category';
  const [district, ...ward] = r.county.split(' ');
  const locality = [...ward, r.town, r.village].filter(Boolean).join(' ');
  if (!r.town || !/^[가-힣0-9 ]{2,30}$/.test(locality)) return 'locality';
  const age = Number(r.age), girth = Number(r.girth_cm), height = Number(r.height_m);
  if (!(Number.isInteger(age) && age >= 50 && age <= 1500 && Number.isInteger(girth) &&
    girth >= 60 && girth <= 1000 && height >= 3 && height <= 44)) return 'measure';
  const lat = Number(r.lat), lon = Number(r.lon);
  const [x, z] = toWorld(lat, lon);
  // A coarse municipality sanity check, not containment. Some island groups
  // extend well beyond the cutoff, so leave those unverified sites out.
  if (!centres.get(province + ' ' + district)?.some(([u, v]) => Math.hypot(x - u, z - v) < 45000)) return 'region';
  return { province, district, locality, town: [...ward, r.town].join(' '),
    species: r.species, use: r.use, age, girth, height, lat, lon, x, z };
}

function treeIndex() {
  const grid = pointGrid();
  const { tile, t } = json('index');
  for (const key of t) {
    const [i, j] = key.split('_').map(Number);
    for (const entry of json('t_' + key)) {
      const [, dx, dz, , , , , , , rank] = entry;
      if (rank === -1) grid.add(tile * i + dx, tile * j + dz, entry);
    }
  }
  return grid;
}

function matchesTile(site, index) {
  // Coordinates in the rendering tiles are rounded to the nearest 0.1 m.
  const hits = index.near(site.x, site.z, 0.072);
  if (hits.length !== 1) return false;
  const [, , , h, g, a, n, name, label] = hits[0][1];
  return h === site.height && g === site.girth && a === site.age && n === 1 &&
    name === site.species && label === site.district + ' ' + site.locality;
}

// A small offline cache serves the 40 m land-cover checks along short walks.
export function landSampler() {
  const cache = new Map();
  return (x, z) => {
    const i = Math.floor(x / 16000), j = Math.floor(z / 16000), key = i + '_' + j;
    let grid = cache.get(key);
    if (!grid) {
      grid = inflateRawSync(readFileSync(source('public/korea/lc_' + key + '.bin')));
      if (grid.readUInt32LE(0) !== 0x434c4b53 || grid.readUInt16LE(4) !== 400 ||
          grid.readUInt16LE(6) !== 40 || grid.length < 160008) throw Error('Unexpected land cover ' + key);
      if (cache.size >= 12) cache.delete(cache.keys().next().value);
      cache.set(key, grid);
    }
    return grid[8 + (Math.floor(z / 40) - 400 * j) * 400 + Math.floor(x / 40) - 400 * i] !== 13;
  };
}

export function verifiedTrees(land, reject) {
  const index = treeIndex(), result = [];
  // Moving one tree can expose another candidate previously hidden by the
  // spacing rule. Screen the entire reviewed county before ranking villages.
  const reviewed = new Set(readCsv(source('data/heritage/tree-coordinate-repairs.csv'))
    .map(row => regions.get(row.province) + ' ' + row.county));
  const township = boundaryTowns();
  function inReviewedTown(site) {
    if (!reviewed.has(site.province + ' ' + site.district)) return true;
    return township(site.x, site.z) === [site.province, site.district, site.town].join('|');
  }
  for (const r of readCsv(source('data/heritage/protected-trees.csv'))) {
    const site = checkRegisterRow(r);
    if (typeof site === 'string') reject(site, r);
    else if (!inReviewedTown(site)) reject('boundary', r);
    else if (!matchesTile(site, index)) reject('tile', r);
    else if (!land(site.x, site.z)) reject('water', r);
    else result.push(site);
  }
  return result;
}
