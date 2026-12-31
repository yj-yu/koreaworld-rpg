// Offline join only. Never fetch or decode a parking tile in the market dialog.
import { readFileSync } from 'node:fs';
import { TILE, lotTrailer } from '../../public/traffic-ext/parking-lots-tile.js';
import { checkPage, regions } from '../../public/journey/daily-markets/catalog.js';
import { xz } from '../lib/korea-cells.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { loadAreas } from '../regional-services/areas.mjs';
import { pointLookup } from './connection-matches.mjs';

const data = new URL('../../public/data/', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, data)));
const dry = (x,z) => groundAt(x,z).every(v => v !== 13 && v !== 255);
export const radius = 350;

// As in map search, reject approximate shared positions, private parking
// and unrecognised fees. A listed capacity says nothing about vacancies.
export function publicLot(entry, gx, gz) {
  if (!Array.isArray(entry)) return;
  const [u,v,label,flags,bays] = entry;
  if (!Number.isInteger(flags) || flags < 0 || flags > 63 || (flags & 33) ||
      !Number.isSafeInteger(bays) || bays < 1 || typeof label !== 'string' ||
      !Number.isInteger(u) || !Number.isInteger(v) || u < 0 || v < 0 || u >= TILE * 10 || v >= TILE * 10) return;
  const fee = (flags >> 3) & 3;
  const name = label.replaceAll('->','→').replaceAll('<-','←').trim();
  if (fee === 3 || ((flags >> 1) & 3) === 3 || !name || name.length > 100 ||
      /[<>\p{Cc}\p{Cf}]|운영중지|폐쇄|폐지|미운영/u.test(name)) return;
  return { name, fee, bays, x:gx * TILE + u / 10, z:gz * TILE + v / 10 };
}

function* lots() {
  const tiles = read('parked-tiles.json')['parking-std'].split(',');
  for (const key of tiles.sort()) {
    if (!/^-?\d+_-?\d+$/.test(key)) throw Error('Invalid parking key ' + key);
    const [gx,gz] = key.split('_').map(Number);
    const b = readFileSync(new URL('parking-std/p_' + key + '.bin', data));
    const trailer = lotTrailer(new DataView(b.buffer, b.byteOffset, b.byteLength));
    if (!trailer) throw Error('Missing lots in ' + key);
    for (const entry of trailer.lots) {
      const lot = publicLot(entry,gx,gz);
      if (lot) yield lot;
    }
  }
}

export function connect(markets, records, district, land) {
  const nearby = pointLookup(markets, {market:radius});
  for (const lot of records) {
    const hits = nearby(lot);
    if (!hits.length || !land(lot.x,lot.z)) continue;
    const area = district(lot.x,lot.z);
    for (const {point:m} of hits) {
      if (!area || m.area !== area) continue;
      const d = Math.hypot(m.x - lot.x,m.z - lot.z);
      if (!m.nearest || d < m.nearest.d) m.nearest = {lot,d};
      if (!lot.fee && (!m.free || d < m.free.d)) m.free = {lot,d};
    }
  }
}

export function marketParking() {
  const geo = loadAreas(), district = (x,z) => geo.names[geo.at(x,z)];
  const markets = [];
  for (const [region,url] of regions) {
    for (const [name,town,lat,lon] of checkPage(read(url),region).rows) {
      const [x,z] = xz(lon / 1e6,lat / 1e6);
      const area = district(x,z);
      if (!area?.endsWith(town) || area.startsWith('서울') || !dry(x,z)) continue;
      markets.push({name, town, region, area, lat, lon, x, z, type:'market'});
    }
  }
  connect(markets, lots(), district, dry);
  return markets.filter(m => m.nearest);
}
