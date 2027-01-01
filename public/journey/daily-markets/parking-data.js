import { pages } from './parking-files.js';
import { readPage } from './read-page.js';

const safe = s => typeof s === 'string' && s.trim() && s.length <= 100 && !/[<>\p{Cc}\p{Cf}]/u.test(s);
const inRange = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;

function lot(entry, market) {
  if (!Array.isArray(entry) || entry.length !== 6) throw Error('Invalid lot fields');
  const [name, x, z, fee, bays, gap] = entry;
  if (!safe(name) || !inRange(x,-2560000,4400000) || !inRange(z,-6240000,5040000) ||
      !inRange(fee,0,2) || !inRange(bays,1,100000) || !inRange(gap,0,350) ||
      Math.abs(Math.hypot(x / 10 - market.x, z / 10 - market.z) - gap) > 1) {
    throw Error('Invalid market lot');
  }
  return { name, x:x / 10, z:z / 10, fee, bays, gap };
}

// Both pages are capped at 200. Compare the projected numbers directly
// without formatting two sets of float keys or allocating a second index.
function findMarket(markets, name, x, z) {
  let match;
  for (let i = 0; i < markets.length; i++) {
    const market = markets[i];
    if (market.x !== x || market.z !== z || market.name !== name) continue;
    if (match) throw Error('Ambiguous market link');
    match = market;
  }
  return match;
}

export function bindLots(page, region, markets, toXZ) {
  if (page?.v !== 1 || page.region !== region || !Array.isArray(page.rows) ||
      !Array.isArray(markets) || markets.length > 200 || page.rows.length > markets.length) {
    throw Error('Invalid parking page');
  }
  const index = new Map();
  for (const record of page.rows) {
    if (!Array.isArray(record) || record.length < 4 || record.length > 5) throw Error('Invalid market link');
    const [name, lat, lon, closest, extra] = record;
    if (!safe(name) || !inRange(lat,33000000,39000000) || !inRange(lon,124000000,132000000)) {
      throw Error('Invalid market coordinates');
    }
    const [x, z] = toXZ(lat / 1e6, lon / 1e6);
    const market = findMarket(markets, name, x, z);
    if (!market || index.has(market)) throw Error('Stale market link');
    const nearest = lot(closest, market);
    let free = nearest.fee ? null : nearest;
    if (record.length === 5) {
      const alternative = lot(extra, market);
      if (free || alternative.fee || alternative.gap < nearest.gap) throw Error('Invalid free alternative');
      free = alternative;
    }
    index.set(market, {nearest,free});
  }
  return index;
}

export async function loadLots(region, rows, toXZ, signal) {
  const url = pages.get(region);
  if (!url) return new Map();
  const page = await readPage(url, signal);
  return bindLots(page, region, rows, toXZ);
}
