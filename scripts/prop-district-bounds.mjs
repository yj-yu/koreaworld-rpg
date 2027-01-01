// Build-only site selection. Runtime modules continue to own the full
// geometry and their individual distance checks.
import { xz } from './lib/korea-cells.mjs';
import { MARKETS, MARKETS_BIG } from '../public/props/market-arcades.js';
import { SOKCHO, JUKDO, SEOMUN, SEONGNAM, DONGMUN, CHILSEONG } from '../public/props/sokcho-market.js';
import { GATES as MARKET_GATES } from '../public/props/market-gates.js';
import { MARKET_STREETS } from '../public/props/market-streets-data.js';
import { ARCADE_STALLS } from '../public/props/market-streets.js';
import { CAMPUSES } from '../public/props/campus-data.js';
import { ROYAL_TOMBS } from '../public/props/royal-tombs-data.js';
import { PED_STREETS } from '../public/props/ped-streets-data.js';
import { PED_STREETS_MORE } from '../public/props/ped-streets-more-data.js';
import { PED_STREETS_CHUNCHEON } from '../public/props/ped-streets-chuncheon-data.js';
import { PED_STREETS_INCHEON } from '../public/props/ped-streets-incheon-data.js';

function circle(x, z, r) {
  return [x - r, z - r, x + r, z + r];
}

// Keep separate towns separate, even when their rows are stored together.
function group(by, id, x, z) {
  if (!by.has(id)) by.set(id, []);
  by.get(id).push(x, z);
}

export function districtPropBounds(bounds) {
  const arcades = new Map(), streets = new Map(), entrances = new Map(), paving = new Map();
  for (const [id, lat, lon, r] of [...MARKETS, ...MARKETS_BIG]) {
    arcades.set(id, circle(...xz(lon, lat), r));
  }
  // Suwon also has stalls under the roof, outside the street polygons.
  for (const id of ARCADE_STALLS) {
    if (!arcades.has(id)) throw Error('Missing market arcade: ' + id);
    streets.set(id, [...arcades.get(id)]);
  }
  // The parent module owns these six child layers. Two share a circle
  // with the ordinary roof list. Keep both extents if they later diverge.
  for (const { id, lat, lon, r } of [SOKCHO, JUKDO, SEOMUN, SEONGNAM, DONGMUN, CHILSEONG]) {
    const coords = circle(...xz(lon, lat), r);
    if (arcades.has(id)) arcades.get(id).push(...coords);
    else arcades.set(id, coords);
  }
  for (const [x, z, , , id] of MARKET_GATES) group(entrances, id, x, z);
  for (const [id, kind, ...args] of MARKET_STREETS.markets) {
    const coords = kind === 'circle' ? circle(...args) : args[0];
    streets.set(id, [...(streets.get(id) || []), ...coords]);
  }
  for (const [x, z, , , index] of MARKET_STREETS.gates) {
    group(streets, MARKET_STREETS.markets[index][0], x, z);
  }
  for (const { p, e } of [PED_STREETS, PED_STREETS_MORE, PED_STREETS_CHUNCHEON, PED_STREETS_INCHEON]) {
    for (const [x, z, , , , , id] of p) group(paving, id, x, z);
    for (const [x, z, , , , id] of e) group(paving, id, x, z);
  }
  return {
    'market-arcades.js': [...arcades.values()].map(bounds),
    'market-gates.js': [...entrances.values()].map(bounds),
    'market-streets.js': [...streets.values()].map(bounds),
    'ped-streets.js': [...paving.values()].map(bounds),
    'regional-campuses.js': CAMPUSES.map(site => bounds(site.poly)),
    'royal-tombs.js': ROYAL_TOMBS.map(([, [x, z]]) => bounds([x, z])),
  };
}
