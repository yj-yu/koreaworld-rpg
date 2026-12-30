import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { loadAreas } from './areas.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { xz } from '../lib/korea-cells.mjs';
import { MARKET_DATA } from '../../public/journey/market-data.js';
import { directory } from '../../public/journey/rural/fair-directory.js';
import { products, regions, checkPage } from '../../public/journey/daily-markets/catalog.js';

const file = name => new URL('../../' + name, import.meta.url);
const read = name => JSON.parse(readFileSync(file(name)));
const standard = 'https://www.data.go.kr/data/15012894/standard.do';
const id = name => name.replace(/\([^)]*\)|\s/g, '');
function excludedEvents() {
  const event = (name, lat, lon) => [id(name), ...xz(lon, lat)];
  return [
    ...read('public/data/market-directory.json').rows.map(([name,,,lat,lon]) => event(name, lat, lon)),
    ...MARKET_DATA.markets.map(([name,,lat,lon]) => event(name, lat, lon)),
    ...directory.map(([name,,,x,z]) => [id(name), x, z]),
  ];
}

export function bake(source = read('data/places/daily-market-goods.json')) {
  const register = read('data/places/portal-regions.json').groups.traditional;
  const hash = createHash('sha256').update(JSON.stringify(register.rows)).digest('hex');
  if (source.version !== 1 || register.url !== standard || source.url !== standard ||
      register.license !== '이용허락범위 제한 없음' || source.pinsSha256 !== hash ||
      source.date < register.dates[0] || source.date > register.dates[1] ||
      JSON.stringify(source.groups) !== JSON.stringify(products)) throw Error('Review SEMAS snapshot');
  const pages = new Map(regions.map(([region]) => [region, { version: 1, region, date: source.date, rows: [] }]));
  const areas = loadAreas(), events = excludedEvents();
  const skipped = { shared: 0, outside: 0, water: 0, event: 0 };
  const targets = new Map();
  let last = -1;
  for (const [index, bits] of source.rows) {
    if (!Number.isInteger(index) || index <= last || !register.rows[index]) throw Error('Invalid market pin');
    last = index;
    const [name, lat, lon] = register.rows[index];
    const key = lat + '/' + lon;
    // Adjacent arcades and floors can share one pin. Do not borrow the
    // goods of a neighbour or choose one by source order.
    if (targets.has(key)) targets.set(key, null);
    else targets.set(key, { name, lat, lon, bits });
  }
  for (const point of targets.values()) {
    if (!point) { skipped.shared++; continue; }
    const { name, lat, lon, bits } = point;
    const [x, z] = xz(lon, lat).map(Math.round);
    const district = areas.names[areas.at(x, z)];
    if (!district) { skipped.outside++; continue; }
    if (groundAt(x, z).some(sample => sample === 13 || sample === 255)) { skipped.water++; continue; }
    const label = id(name);
    if (events.some(([other, mx, mz]) => Math.hypot(x - mx, z - mz) <= (label === other ? 500 : 15))) {
      skipped.event++;
      continue;
    }
    let province = district.split(' ')[0];
    const town = district.slice(province.length + 1) || district;
    if (province === '전남광주') province = town.endsWith('구') ? '광주' : '전남';
    pages.get(province).rows.push([name, town, Math.round(lat * 1e6), Math.round(lon * 1e6), bits]);
  }
  return { pages, skipped };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { pages, skipped } = bake();
  const check = process.argv.includes('--check');
  if (!check) mkdirSync(file('public/data/daily-markets/'), { recursive: true });
  let total = 0;
  for (const [province, url] of regions) {
    const data = checkPage(pages.get(province), province);
    const payload = JSON.stringify(data) + '\n';
    if (check) {
      if (readFileSync(url, 'utf8') !== payload) throw Error('Stale daily market page ' + province);
    } else writeFileSync(url, payload);
    total += data.rows.length;
  }
  console.log({ total, skipped });
}
